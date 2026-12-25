#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <cuda_runtime.h>
#define CK(call) do { cudaError_t e = (call); if (e != cudaSuccess) { \
  fprintf(stderr, "[CUDA ERROR] %s:%d %s\n", __FILE__, __LINE__, cudaGetErrorString(e)); exit(1); } } while (0)
#define CODE_DIM 60
#define MAX_PARAMS 32
#define MAX_LAYERS 8                     
static FILE* fp;
static int rd_i32() { int v; if (fread(&v,4,1,fp)!=1) { fprintf(stderr,"rd_i32 EOF\n"); exit(1);} return v; }
static float rd_f32() { float v; if (fread(&v,4,1,fp)!=1) { fprintf(stderr,"rd_f32 EOF\n"); exit(1);} return v; }
static void wr_i32(int v) { fwrite(&v,4,1,fp); }
static void wr_f32(float v) { fwrite(&v,4,1,fp); }
typedef struct {
  char name[64]; int shape[4]; int rank; int count;
  float *h, *d, *g, *m, *v;
} Param;
static Param params[MAX_PARAMS];
static int nParams = 0;
static int findParam(const char* name) {
  for (int i=0;i<nParams;i++) if (strcmp(params[i].name,name)==0) return i;
  return -1;
}
static void readParams() {
  nParams = rd_i32();
  if (nParams > MAX_PARAMS) { fprintf(stderr,"参数过多\n"); exit(1); }
  for (int p=0;p<nParams;p++) {
    Param* q=&params[p];
    int nameLen=rd_i32();
    if(nameLen<0||nameLen>=64){fprintf(stderr,"[参数名长度非法]\n");exit(2);}
    fread(q->name,1,nameLen,fp); q->name[nameLen]=0;
    q->rank=rd_i32();
    int cnt=1;
    for (int i=0;i<q->rank;i++){ q->shape[i]=rd_i32(); cnt*=q->shape[i]; }
    int storedCount=rd_i32();                                
    (void)storedCount;
    q->count=cnt;
    q->h=(float*)malloc(sizeof(float)*cnt);
    for (int i=0;i<cnt;i++) q->h[i]=rd_f32();
    CK(cudaMalloc(&q->d,sizeof(float)*cnt));
    CK(cudaMalloc(&q->g,sizeof(float)*cnt));
    CK(cudaMalloc(&q->m,sizeof(float)*cnt));
    CK(cudaMalloc(&q->v,sizeof(float)*cnt));
    CK(cudaMemcpy(q->d,q->h,sizeof(float)*cnt,cudaMemcpyHostToDevice));
    CK(cudaMemset(q->g,0,sizeof(float)*cnt));
    CK(cudaMemset(q->m,0,sizeof(float)*cnt));
    CK(cudaMemset(q->v,0,sizeof(float)*cnt));
  }
}
static void writeParams(const char* path) {
  fp=fopen(path,"wb");
  if(!fp){perror("weights_out.bin");exit(1);}
  wr_i32(0x4E335432); wr_i32(nParams);
  for (int p=0;p<nParams;p++) {
    Param* q=&params[p];
    CK(cudaMemcpy(q->h,q->d,sizeof(float)*q->count,cudaMemcpyDeviceToHost));
    int nameLen=(int)strlen(q->name);
    wr_i32(nameLen); fwrite(q->name,1,nameLen,fp);
    wr_i32(q->rank);
    for(int i=0;i<q->rank;i++) wr_i32(q->shape[i]);
    wr_i32(q->count);
    for(int i=0;i<q->count;i++) wr_f32(q->h[i]);
  }
  fclose(fp);
}
__global__ void k_embed_fwd(const int* ids,const float* W,float* out,int T,int E){
  int idx=blockIdx.x*blockDim.x+threadIdx.x;
  int e=idx%E, bt=idx/E;
  out[idx]=W[ids[bt]*E+e];
}
__global__ void k_embed_bwd(const int* ids,const float* grad,float* dW,int T,int E){
  int idx=blockIdx.x*blockDim.x+threadIdx.x;
  int e=idx%E, bt=idx/E;
  atomicAdd(&dW[ids[bt]*E+e],grad[idx]);
}
__global__ void k_linear_fwd(const float* x,const float* W,const float* bias,float* out,
                             int B,int IN,int OUT){
  int o=blockIdx.x*blockDim.x+threadIdx.x, b=blockIdx.y;
  if(o>=OUT) return;
  float s=bias?bias[o]:0.0f;
  const float* xr=x+(size_t)b*IN;
  const float* wr=W+(size_t)o*IN;
  for(int i=0;i<IN;i++) s+=xr[i]*wr[i];
  out[(size_t)b*OUT+o]=s;
}
__global__ void k_linear_dx(const float* dy,const float* W,float* dx,int B,int IN,int OUT){
  int i=blockIdx.x*blockDim.x+threadIdx.x, b=blockIdx.y;
  if(i>=IN) return;
  float s=0.0f;
  const float* dyr=dy+(size_t)b*OUT;
  for(int o=0;o<OUT;o++) s+=dyr[o]*W[(size_t)o*IN+i];
  dx[(size_t)b*IN+i]=s;
}
__global__ void k_linear_dW(const float* dy,const float* x,float* dW,int B,int IN,int OUT){
  int i=blockIdx.x*blockDim.x+threadIdx.x, o=blockIdx.y;
  if(i>=IN) return;
  float s=0.0f;
  for(int b=0;b<B;b++) s+=dy[(size_t)b*OUT+o]*x[(size_t)b*IN+i];
  dW[(size_t)o*IN+i]=s;
}
__global__ void k_linear_db(const float* dy,float* db,int B,int OUT){
  int o=blockIdx.x*blockDim.x+threadIdx.x;
  if(o>=OUT) return;
  float s=0.0f;
  for(int b=0;b<B;b++) s+=dy[(size_t)b*OUT+o];
  db[o]=s;
}
__global__ void k_relu_fwd(float* x,int n){
  int i=blockIdx.x*blockDim.x+threadIdx.x;
  if(i<n) x[i]=fmaxf(0.0f,x[i]);
}
__global__ void k_relu_bwd(const float* x,float* dy,int n){
  int i=blockIdx.x*blockDim.x+threadIdx.x;
  if(i<n && x[i]<=0.0f) dy[i]=0.0f;
}
__global__ void k_mse(const float* pred,const float* target,float* dpred,float* lossBuf,int n){
  int i=blockIdx.x*blockDim.x+threadIdx.x;
  if(i>=n) return;
  float d=pred[i]-target[i];
  dpred[i]=2.0f*d/(float)n;
  atomicAdd(lossBuf,d*d/(float)n);
}
__global__ void k_adam(float* p,float* g,float* m,float* v,int n,
                       float lr,float b1,float b2,float eps,float bc1,float bc2){
  int i=blockIdx.x*blockDim.x+threadIdx.x;
  if(i>=n) return;
  float gi=g[i];
  m[i]=b1*m[i]+(1.0f-b1)*gi;
  v[i]=b2*v[i]+(1.0f-b2)*gi*gi;
  p[i]-=lr*(m[i]/bc1)/(sqrtf(v[i]/bc2)+eps);
}
static float* dev(int n){ float* p; CK(cudaMalloc(&p,sizeof(float)*n)); CK(cudaMemset(p,0,sizeof(float)*n)); return p; }
static int* devi(int n){ int* p; CK(cudaMalloc(&p,sizeof(int)*n)); return p; }
static void hiddenBackward(const float* dy,const float* input,Param* W,Param* b,
                           float* dprev,int B,int IN,int H,int threads){
  dim3 gW((IN+threads-1)/threads,H);
  k_linear_dW<<<gW,threads>>>(dy,input,W->g,B,IN,H);
  k_linear_db<<<(H+threads-1)/threads,threads>>>(dy,b->g,B,H);
  dim3 gX((IN+threads-1)/threads,B);
  k_linear_dx<<<gX,threads>>>(dy,W->d,dprev,B,IN,H);
}
int main(int argc,char** argv){
  const char* dataPath=argc>1?argv[1]:"train.bin";
  const char* outPath=argc>2?argv[2]:"weights_out.bin";
  fp=fopen(dataPath,"rb");
  if(!fp){perror("train.bin");return 1;}
  int magic=rd_i32();
  if(magic!=0x4E335431){fprintf(stderr,"magic 错误 0x%X\n",magic);return 1;}
  int embedDim=rd_i32(),hidden=rd_i32(),layers=rd_i32();
  int vocabSize=rd_i32(),maxTokens=rd_i32();
  int epochs=rd_i32(),batchSize=rd_i32();
  float lr=rd_f32(); int seed=rd_i32(); int numSamples=rd_i32();
  int flatDim=maxTokens*embedDim;
  fprintf(stderr,"[INFO] embed=%d hidden=%d layers=%d vocab=%d tokens=%d flat=%d\n",
          embedDim,hidden,layers,vocabSize,maxTokens,flatDim);
  fprintf(stderr,"[INFO] epochs=%d batch=%d lr=%.6f samples=%d\n",epochs,batchSize,lr,numSamples);
  int* hIds=(int*)malloc(sizeof(int)*numSamples*maxTokens);
  float* hTgt=(float*)malloc(sizeof(float)*numSamples*CODE_DIM);
  for(int s=0;s<numSamples;s++){
    for(int t=0;t<maxTokens;t++) hIds[s*maxTokens+t]=rd_i32();
    for(int c=0;c<CODE_DIM;c++) hTgt[s*CODE_DIM+c]=rd_f32();
  }
  int* dIdsAll=devi(numSamples*maxTokens);
  CK(cudaMemcpy(dIdsAll,hIds,sizeof(int)*numSamples*maxTokens,cudaMemcpyHostToDevice));
  readParams(); fclose(fp);
  int iEmbed=findParam("embed.weight");
  int iF1W=findParam("fc1.W"),iF1b=findParam("fc1.b");
  int iF2W=findParam("fc2.W"),iF2b=findParam("fc2.b");
  int iF3W=findParam("fc3.W"),iF3b=findParam("fc3.b");
  int iExW[MAX_LAYERS],iExb[MAX_LAYERS],nEx=layers-2;
  for(int i=0;i<nEx;i++){
    char nm[64];
    snprintf(nm,64,"fcx%d.W",i); iExW[i]=findParam(nm);
    snprintf(nm,64,"fcx%d.b",i); iExb[i]=findParam(nm);
  }
  if(iEmbed<0||iF1W<0||iF2W<0||iF3W<0){fprintf(stderr,"缺少必要权重\n");return 1;}
  int L=2+nEx;
  if(L>MAX_LAYERS){fprintf(stderr,"层数超限\n");return 1;}
  float* dAct[MAX_LAYERS];                          
  float* dGrad[MAX_LAYERS];                  
  for(int i=0;i<L;i++){ dAct[i]=dev(batchSize*hidden); dGrad[i]=dev(batchSize*hidden); }
  float* dFlat=dev(batchSize*flatDim);
  float* dFlatGrad=dev(batchSize*flatDim);
  float* dPred=dev(batchSize*CODE_DIM);
  float* dDpred=dev(batchSize*CODE_DIM);
  float* dLoss=dev(1);
  int* dIds=devi(batchSize*maxTokens);
  int* hbIds=(int*)malloc(sizeof(int)*batchSize*maxTokens);
  float* hbTgt=(float*)malloc(sizeof(float)*batchSize*CODE_DIM);
  float* dBatchTgt=dev(batchSize*CODE_DIM);
  int threads=256;
  dim3 gOut((hidden+threads-1)/threads);                          
  dim3 gIn((flatDim+threads-1)/threads);                          
  dim3 gCode((CODE_DIM+threads-1)/threads);
  float firstLoss=0,lastLoss=0; long t=0;
  const float b1=0.9f,b2=0.999f,eps=1e-8f;
  for(int ep=0;ep<epochs;ep++){
    int* order=(int*)malloc(sizeof(int)*numSamples);
    for(int i=0;i<numSamples;i++) order[i]=i;
    for(int i=numSamples-1;i>0;i--){
      unsigned int h=(unsigned int)(i*2654435761u+(ep+1)*2246822519u+(unsigned int)seed);
      h^=h>>15; h*=2246822519u; h^=h>>13;
      int j=(int)(h%(i+1));
      int tmp=order[i]; order[i]=order[j]; order[j]=tmp;
    }
    float totalLoss=0; int batches=0;
    for(int s=0;s<numSamples;s+=batchSize){
      int n=numSamples-s<batchSize?numSamples-s:batchSize;
      for(int b=0;b<n;b++){
        memcpy(hbIds+(size_t)b*maxTokens,hIds+(size_t)order[s+b]*maxTokens,sizeof(int)*maxTokens);
        memcpy(hbTgt+(size_t)b*CODE_DIM,hTgt+(size_t)order[s+b]*CODE_DIM,sizeof(float)*CODE_DIM);
      }
      CK(cudaMemcpy(dIds,hbIds,sizeof(int)*n*maxTokens,cudaMemcpyHostToDevice));
      CK(cudaMemcpy(dBatchTgt,hbTgt,sizeof(float)*n*CODE_DIM,cudaMemcpyHostToDevice));
      for(int p=0;p<nParams;p++) CK(cudaMemset(params[p].g,0,sizeof(float)*params[p].count));
      CK(cudaMemset(dLoss,0,sizeof(float)));
      dim3 gEmb((n*flatDim+threads-1)/threads);
      k_embed_fwd<<<gEmb,threads>>>(dIds,params[iEmbed].d,dFlat,maxTokens,embedDim);
      k_linear_fwd<<<dim3(gOut.x,n),threads>>>(dFlat,params[iF1W].d,params[iF1b].d,dAct[0],n,flatDim,hidden);
      k_relu_fwd<<<(n*hidden+threads-1)/threads,threads>>>(dAct[0],n*hidden);
      k_linear_fwd<<<dim3(gOut.x,n),threads>>>(dAct[0],params[iF2W].d,params[iF2b].d,dAct[1],n,hidden,hidden);
      k_relu_fwd<<<(n*hidden+threads-1)/threads,threads>>>(dAct[1],n*hidden);
      for(int i=0;i<nEx;i++){
        k_linear_fwd<<<dim3(gOut.x,n),threads>>>(dAct[1+i],params[iExW[i]].d,params[iExb[i]].d,dAct[2+i],n,hidden,hidden);
        k_relu_fwd<<<(n*hidden+threads-1)/threads,threads>>>(dAct[2+i],n*hidden);
      }
      k_linear_fwd<<<dim3(gCode.x,n),threads>>>(dAct[L-1],params[iF3W].d,params[iF3b].d,dPred,n,hidden,CODE_DIM);
      k_mse<<<(n*CODE_DIM+threads-1)/threads,threads>>>(dPred,dBatchTgt,dDpred,dLoss,n*CODE_DIM);
      k_linear_dW<<<dim3(gIn.x,CODE_DIM),threads>>>(dDpred,dAct[L-1],params[iF3W].g,n,hidden,CODE_DIM);
      k_linear_db<<<dim3(gCode.x),threads>>>(dDpred,params[iF3b].g,n,CODE_DIM);
      k_linear_dx<<<dim3(gOut.x,n),threads>>>(dDpred,params[iF3W].d,dGrad[L-1],n,hidden,CODE_DIM);
      for(int i=L-1;i>=0;i--){
        k_relu_bwd<<<(n*hidden+threads-1)/threads,threads>>>(dAct[i],dGrad[i],n*hidden);
        const float* input = (i==0)? dFlat : dAct[i-1];
        float* dprev = (i==0)? dFlatGrad : dGrad[i-1];
        Param* Wp; Param* bp; int IN;
        if(i==0){ Wp=&params[iF1W]; bp=&params[iF1b]; IN=flatDim; }
        else if(i==1){ Wp=&params[iF2W]; bp=&params[iF2b]; IN=hidden; }
        else { int k=i-2; Wp=&params[iExW[k]]; bp=&params[iExb[k]]; IN=hidden; }
        hiddenBackward(dGrad[i],input,Wp,bp,dprev,n,IN,hidden,threads);
      }
      k_embed_bwd<<<(n*flatDim+threads-1)/threads,threads>>>(dIds,dFlatGrad,params[iEmbed].g,maxTokens,embedDim);
      t++;
      float bc1=1.0f-powf(b1,(float)t), bc2=1.0f-powf(b2,(float)t);
      for(int p=0;p<nParams;p++){
        Param* q=&params[p];
        k_adam<<<(q->count+threads-1)/threads,threads>>>(q->d,q->g,q->m,q->v,q->count,lr,b1,b2,eps,bc1,bc2);
      }
      float lv=0; CK(cudaMemcpy(&lv,dLoss,sizeof(float),cudaMemcpyDeviceToHost));
      totalLoss+=lv; batches++;
    }
    free(order);
    float avg=totalLoss/(batches>0?batches:1);
    if(ep==0) firstLoss=avg;
    lastLoss=avg;
    printf("epoch %d/%d loss %.6f\n",ep+1,epochs,avg);
    fflush(stdout);
  }
  writeParams(outPath);
  fprintf(stderr,"[INFO] 完成 first=%.6f final=%.6f -> %s\n",firstLoss,lastLoss,outPath);
  return 0;
}
