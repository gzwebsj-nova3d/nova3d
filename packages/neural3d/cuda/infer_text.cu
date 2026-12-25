#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <cuda_runtime.h>
#define CK(call) do { cudaError_t e=(call); if(e!=cudaSuccess){ \
  fprintf(stderr,"[CUDA ERROR] %s:%d %s\n",__FILE__,__LINE__,cudaGetErrorString(e)); exit(1);} } while(0)
#define CODE_DIM 60
#define MAX_PARAMS 32
#define MAX_LAYERS 8
static FILE* fp;
static int rd_i32(){int v;if(fread(&v,4,1,fp)!=1){fprintf(stderr,"rd_i32 EOF\n");exit(1);}return v;}
static float rd_f32(){float v;if(fread(&v,4,1,fp)!=1){fprintf(stderr,"rd_f32 EOF\n");exit(1);}return v;}
typedef struct { char name[64]; int shape[4]; int rank; int count; float* d; } Param;
static Param params[MAX_PARAMS];
static int nParams=0;
static int findParam(const char* n){for(int i=0;i<nParams;i++) if(!strcmp(params[i].name,n)) return i;return -1;}
static void readParams(){
  nParams=rd_i32();
  if(nParams>MAX_PARAMS){fprintf(stderr,"参数过多\n");exit(1);}
  for(int p=0;p<nParams;p++){
    Param* q=&params[p];
    int len=rd_i32();
    if(len<0||len>=64){fprintf(stderr,"参数名长度非法\n");exit(2);}
    fread(q->name,1,len,fp); q->name[len]=0;
    q->rank=rd_i32();
    int cnt=1;
    for(int i=0;i<q->rank;i++){q->shape[i]=rd_i32();cnt*=q->shape[i];}
    int stored=rd_i32(); (void)stored;
    q->count=cnt;
    float* h=(float*)malloc(sizeof(float)*cnt);
    for(int i=0;i<cnt;i++) h[i]=rd_f32();
    CK(cudaMalloc(&q->d,sizeof(float)*cnt));
    CK(cudaMemcpy(q->d,h,sizeof(float)*cnt,cudaMemcpyHostToDevice));
    free(h);
  }
}
__global__ void k_embed_fwd(const int* ids,const float* W,float* out,int T,int E){
  int idx=blockIdx.x*blockDim.x+threadIdx.x;
  int e=idx%E, bt=idx/E;
  out[idx]=W[ids[bt]*E+e];
}
__global__ void k_linear_fwd(const float* x,const float* W,const float* bias,float* out,int IN,int OUT){
  int o=blockIdx.x*blockDim.x+threadIdx.x;
  if(o>=OUT) return;
  float s=bias?bias[o]:0.0f;
  for(int i=0;i<IN;i++) s+=x[i]*W[(size_t)o*IN+i];
  out[o]=s;
}
__global__ void k_relu_fwd(float* x,int n){
  int i=blockIdx.x*blockDim.x+threadIdx.x;
  if(i<n) x[i]=fmaxf(0.0f,x[i]);
}
static float* dev(int n){float* p;CK(cudaMalloc(&p,sizeof(float)*n));return p;}
static int* devi(int n){int* p;CK(cudaMalloc(&p,sizeof(int)*n));return p;}
int main(int argc,char** argv){
  const char* inPath=argc>1?argv[1]:"infer.bin";
  const char* outPath=argc>2?argv[2]:"infer_out.bin";
  fp=fopen(inPath,"rb");
  if(!fp){perror("infer.bin");return 1;}
  if(rd_i32()!=0x4E335433){fprintf(stderr,"infer.bin magic 错误\n");return 1;}
  int embedDim=rd_i32(),hidden=rd_i32(),layers=rd_i32();
  int vocab=rd_i32(),maxTokens=rd_i32();
  int nEx=layers-2;
  if(nEx<0||nEx>MAX_LAYERS-2){fprintf(stderr,"层数非法\n");return 1;}
  int* hIds=(int*)malloc(sizeof(int)*maxTokens);
  for(int t=0;t<maxTokens;t++) hIds[t]=rd_i32();
  readParams(); fclose(fp);
  int iEmbed=findParam("embed.weight");
  int iF1W=findParam("fc1.W"),iF1b=findParam("fc1.b");
  int iF2W=findParam("fc2.W"),iF2b=findParam("fc2.b");
  int iF3W=findParam("fc3.W"),iF3b=findParam("fc3.b");
  int iExW[MAX_LAYERS],iExb[MAX_LAYERS];
  for(int i=0;i<nEx;i++){
    char nm[64];
    snprintf(nm,64,"fcx%d.W",i); iExW[i]=findParam(nm);
    snprintf(nm,64,"fcx%d.b",i); iExb[i]=findParam(nm);
    if(iExW[i]<0||iExb[i]<0){fprintf(stderr,"缺少 %s\n",nm);return 1;}
  }
  if(iEmbed<0||iF1W<0||iF1b<0||iF2W<0||iF2b<0||iF3W<0||iF3b<0){
    fprintf(stderr,"缺少必要权重\n");return 1;
  }
  int devId=0; CK(cudaGetDevice(&devId));
  cudaDeviceProp prop; CK(cudaGetDeviceProperties(&prop,devId));
  fprintf(stderr,"[GPU] %s (sm_%d.%d)\n",prop.name,prop.major,prop.minor);
  int flatDim=maxTokens*embedDim;
  int* dIds=devi(maxTokens);
  CK(cudaMemcpy(dIds,hIds,sizeof(int)*maxTokens,cudaMemcpyHostToDevice));
  float* dFlat=dev(flatDim);
  float* dAct[MAX_LAYERS];
  for(int i=0;i<2+nEx;i++) dAct[i]=dev(hidden);
  float* dPred=dev(CODE_DIM);
  cudaEvent_t t0,t1;
  CK(cudaEventCreate(&t0)); CK(cudaEventCreate(&t1));
  CK(cudaEventRecord(t0,0));
  const int threads=256;
  dim3 gEmb((flatDim+threads-1)/threads);
  k_embed_fwd<<<gEmb,threads>>>(dIds,params[iEmbed].d,dFlat,maxTokens,embedDim);
  dim3 gHidden((hidden+threads-1)/threads);
  dim3 gCode((CODE_DIM+threads-1)/threads);
  k_linear_fwd<<<gHidden,threads>>>(dFlat,params[iF1W].d,params[iF1b].d,dAct[0],flatDim,hidden);
  k_relu_fwd<<<(hidden+threads-1)/threads,threads>>>(dAct[0],hidden);
  k_linear_fwd<<<gHidden,threads>>>(dAct[0],params[iF2W].d,params[iF2b].d,dAct[1],hidden,hidden);
  k_relu_fwd<<<(hidden+threads-1)/threads,threads>>>(dAct[1],hidden);
  for(int i=0;i<nEx;i++){
    k_linear_fwd<<<gHidden,threads>>>(dAct[1+i],params[iExW[i]].d,params[iExb[i]].d,dAct[2+i],hidden,hidden);
    k_relu_fwd<<<(hidden+threads-1)/threads,threads>>>(dAct[2+i],hidden);
  }
  k_linear_fwd<<<gCode,threads>>>(dAct[1+nEx],params[iF3W].d,params[iF3b].d,dPred,hidden,CODE_DIM);
  CK(cudaEventRecord(t1,0));
  CK(cudaEventSynchronize(t1));
  float ms=0; CK(cudaEventElapsedTime(&ms,t0,t1));
  float code[CODE_DIM];
  CK(cudaMemcpy(code,dPred,sizeof(float)*CODE_DIM,cudaMemcpyDeviceToHost));
  fp=fopen(outPath,"wb");
  if(!fp){perror(outPath);return 1;}
  int magic=0x4E335434; fwrite(&magic,4,1,fp);
  fwrite(code,sizeof(float),CODE_DIM,fp);
  fclose(fp);
  fprintf(stderr,"[INFO] forward GPU 耗时 %.3f ms -> %s\n",ms,outPath);
  for(int i=0;i<CODE_DIM;i++) printf("%.6f%s",code[i],i+1<CODE_DIM?" ":"\n");
  return 0;
}
