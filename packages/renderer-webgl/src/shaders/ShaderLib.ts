export const VERT_STANDARD = `
precision highp float;

// 属性 location 由 ShaderProgram 在链接前通过 bindAttribLocation 固定，
// 与 ATTRIBUTE_SLOTS 约定一致（GLSL ES 1.00 不支持 layout 限定符）。
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec2 aUv;
#ifdef USE_VERTEX_COLOR
attribute vec3 aColor;
#endif
#ifdef USE_NORMAL_MAP
attribute vec4 aTangent;
#endif

uniform mat4 uModel;
uniform mat4 uViewProjection;
uniform mat3 uNormalMatrix;

varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec2 vUv;
#ifdef USE_VERTEX_COLOR
varying vec3 vColor;
#endif
#ifdef USE_NORMAL_MAP
varying vec3 vTangent;
varying vec3 vBitangent;
#endif

void main() {
  vec4 worldPos = uModel * vec4(aPosition, 1.0);
  vWorldPos = worldPos.xyz;
  vNormal = normalize(uNormalMatrix * aNormal);
  vUv = aUv;
#ifdef USE_VERTEX_COLOR
  vColor = aColor;
#endif
#ifdef USE_NORMAL_MAP
  vTangent = normalize(uNormalMatrix * aTangent.xyz);
  vBitangent = normalize(cross(vNormal, vTangent) * aTangent.w);
#endif
  gl_Position = uViewProjection * worldPos;
}
`;
export const FRAG_STANDARD = `
precision highp float;

varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec2 vUv;
#ifdef USE_VERTEX_COLOR
varying vec3 vColor;
#endif
#ifdef USE_NORMAL_MAP
varying vec3 vTangent;
varying vec3 vBitangent;
#endif

uniform sampler2D uBaseColorTexture;
uniform sampler2D uNormalTexture;
uniform sampler2D uMetallicRoughnessTexture;
uniform sampler2D uEmissiveTexture;
uniform vec4 uBaseColorTextureTransform;
uniform float uBaseColorTextureRotation;

uniform vec3 uBaseColor;
uniform vec3 uEmissive;
uniform float uEmissiveIntensity;
uniform float uMetallic;
uniform float uRoughness;
uniform float uOpacity;

uniform vec3 uCameraPos;

// 光照：固定上限，未使用的槽位强度为 0
uniform vec4 uLightColor[4];      // rgb = 颜色, a = 强度
uniform vec4 uLightDirPos[4];     // xyz = 方向或位置, w = 类型(0=dir,1=point)
uniform vec4 uLightParams[4];     // x = range, y = decay
uniform vec4 uAmbient;            // rgb = 环境光颜色, a = 强度

// 环境与色调映射（由渲染器逐帧上传，支持面板实时调节）
uniform float uExposure;          // 曝光倍数（线性空间，映射前）
uniform float uEnvIntensity;      // 环境反射强度
uniform vec3 uEnvSkyColor;        // 环境天空色（线性）
uniform vec3 uEnvGroundColor;     // 环境地面色（线性）

#ifdef USE_SHADOWS
// 级联阴影贴图：两张 RGBA 打包深度图（兼容 WebGL1/2），逐帧上传光空间矩阵
uniform sampler2D uShadowMap0;
uniform sampler2D uShadowMap1;
uniform mat4 uShadowMat0;
uniform mat4 uShadowMat1;
uniform vec4 uShadowParams;       // x = 基础深度偏移, y = 阴影强度, z = PCF 步长(纹素)
uniform float uShadowLightIndex;  // 投影平行光的灯光索引（-1 = 无；其余光作补光不受阴影影响）
#endif
#ifdef USE_SSAO
// 屏幕空间环境光遮蔽：半分辨率 AO 缓冲，按屏幕坐标采样
uniform sampler2D uAOTexture;
uniform vec4 uAOParams;           // x = 屏幕宽, y = 屏幕高, z = 遮蔽强度
#endif

// 平面反射：渲染器离屏渲染「镜像相机视图」后，reflection > 0 的表面按屏幕坐标采样
uniform sampler2D uReflectionMap;
uniform vec4 uReflectionParams;   // x = 屏幕宽, y = 屏幕高, z = 本材质反射强度
// 反射 pass 裁剪：丢弃反射面下方的片元，避免镜像里再出现一层地板
uniform float uClipEnabled;
uniform vec4 uClipPlane;          // xyz = 平面法线(单位), w = -dot(N, P)

uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;

uniform float uAlphaCutoff;

const float PI = 3.14159265359;

vec2 transformUv(vec2 uv) {
  float c = cos(uBaseColorTextureRotation);
  float s = sin(uBaseColorTextureRotation);
  vec2 scaled = uv * uBaseColorTextureTransform.xy + uBaseColorTextureTransform.zw;
  return vec2(c * scaled.x - s * scaled.y, s * scaled.x + c * scaled.y);
}

#ifdef USE_NORMAL_MAP
vec3 perturbNormal(vec3 normal, vec2 uv) {
  mat3 tbn = mat3(normalize(vTangent), normalize(vBitangent), normalize(normal));
  return normalize(tbn * (texture2D(uNormalTexture, uv).xyz * 2.0 - 1.0));
}
#endif

/** GGX 法线分布：roughness 越小高光越锐利 */
float distributionGGX(float NdotH, float roughness) {
  float a = roughness * roughness;
  float a2 = a * a;
  float d = NdotH * NdotH * (a2 - 1.0) + 1.0;
  return a2 / max(PI * d * d, 1e-5);
}

/** Smith 几何项（Schlick-GGX 近似）：同时考虑视线与光线方向的遮蔽 */
float geometrySchlickGGX(float NdotX, float roughness) {
  float r = roughness + 1.0;
  float k = (r * r) / 8.0;
  return NdotX / max(NdotX * (1.0 - k) + k, 1e-5);
}

float geometrySmith(float NdotV, float NdotL, float roughness) {
  return geometrySchlickGGX(NdotV, roughness) * geometrySchlickGGX(NdotL, roughness);
}

/** Schlick 菲涅尔：掠射角反射增强，金属用 albedo 作为 F0 */
vec3 fresnelSchlick(float VdotH, vec3 F0) {
  return F0 + (1.0 - F0) * pow(1.0 - VdotH, 5.0);
}

/**
 * 程序化环境采样：用反射方向在天空/地面渐变上取值。
 * 粗糙度越高越接近环境平均色，模拟预滤波 mipmap 的模糊效果；
 * 平行光方向叠加一圈热斑，让金属表面出现可读的光源倒影。
 */
vec3 sampleEnvironment(vec3 dir, float roughness) {
  float t = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 color = mix(uEnvGroundColor, uEnvSkyColor, pow(t, 0.8));

  float sharpness = mix(160.0, 3.0, clamp(roughness, 0.0, 1.0));
  for (int i = 0; i < 4; i++) {
    if (uLightColor[i].a <= 0.0) continue;
    if (uLightDirPos[i].w >= 0.5) continue; // 只把平行光当作天空中的太阳
    float s = max(dot(dir, normalize(uLightDirPos[i].xyz)), 0.0);
    color += uLightColor[i].rgb * uLightColor[i].a * pow(s, sharpness) * 0.3;
  }

  vec3 average = (uEnvSkyColor + uEnvGroundColor) * 0.5;
  return mix(color, average, clamp(roughness * 0.75, 0.0, 0.85));
}

/** ACES filmic 近似：高光滚降自然，避免 Reinhard 的灰蒙感 */
vec3 acesFilm(vec3 x) {
  float a = 2.51;
  float b = 0.03;
  float c = 2.43;
  float d = 0.59;
  float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

#ifdef USE_SHADOWS
/** RGBA 打包深度解码（32bit 精度，场景尺度下无条纹） */
float unpackDepth(vec4 rgba) {
  return dot(rgba, vec4(1.0, 1.0 / 255.0, 1.0 / 65025.0, 1.0 / 16581375.0));
}

/** 3x3 PCF 软阴影采样 */
float sampleShadowMap(sampler2D map, vec3 coords, float bias, float soft) {
  if (coords.z >= 0.999) return 1.0;
  float sum = 0.0;
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      vec2 off = vec2(float(x), float(y)) * soft * 0.00048;
      float d = unpackDepth(texture2D(map, coords.xy + off));
      sum += coords.z - bias > d ? 0.0 : 1.0;
    }
  }
  return sum / 9.0;
}

/**
 * 级联阴影：先试第一级（近处高精度），越界再退到第二级；
 * 全在级联之外或沿光路已越过最远深度时视为被照亮。
 */
float calculateShadow(vec3 worldPos, vec3 N, float NdotL) {
  float bias = max(uShadowParams.x * (1.0 - NdotL), uShadowParams.x * 0.4);
  vec4 p0 = uShadowMat0 * vec4(worldPos, 1.0);
  vec3 c0 = p0.xyz / p0.w * 0.5 + 0.5;
  if (c0.x > 0.002 && c0.x < 0.998 && c0.y > 0.002 && c0.y < 0.998 && c0.z < 1.0) {
    return sampleShadowMap(uShadowMap0, c0, bias, uShadowParams.z);
  }
  vec4 p1 = uShadowMat1 * vec4(worldPos, 1.0);
  vec3 c1 = p1.xyz / p1.w * 0.5 + 0.5;
  if (c1.x > 0.0 && c1.x < 1.0 && c1.y > 0.0 && c1.y < 1.0 && c1.z < 1.0) {
    return sampleShadowMap(uShadowMap1, c1, bias, uShadowParams.z * 1.8);
  }
  return 1.0;
}
#endif

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCameraPos - vWorldPos);
  // 反射 pass：只保留反射面上方的场景，镜像视图才不会画出地板背面
  if (uClipEnabled > 0.5 && dot(vec4(vWorldPos, 1.0), uClipPlane) < 0.0) {
    discard;
  }
  vec2 uv = transformUv(vUv);

  // 双面渲染时翻转背面法线
#ifdef USE_DOUBLE_SIDE
  if (!gl_FrontFacing) {
    N = -N;
  }
#endif

#ifdef USE_NORMAL_MAP
  N = perturbNormal(N, uv);
#endif

  vec4 baseSample = vec4(1.0);
  float opacity = uOpacity;
  float metallic = uMetallic;
  float roughness = uRoughness;
  vec3 emissive = uEmissive;
#ifdef USE_BASE_COLOR_TEXTURE
  baseSample = texture2D(uBaseColorTexture, uv);
#endif
#ifdef USE_METALLIC_ROUGHNESS_TEXTURE
  vec4 mrSample = texture2D(uMetallicRoughnessTexture, uv);
  metallic *= mrSample.b;
  roughness *= mrSample.g;
#endif
#ifdef USE_EMISSIVE_TEXTURE
  emissive *= pow(texture2D(uEmissiveTexture, uv).rgb, vec3(2.2));
#endif

  vec3 albedo = uBaseColor * baseSample.rgb;
#ifdef USE_BASE_COLOR_TEXTURE
  albedo = uBaseColor * pow(baseSample.rgb, vec3(2.2));
#endif
#ifdef USE_VERTEX_COLOR
  albedo *= vColor;
#endif
  opacity *= baseSample.a;

  metallic = clamp(metallic, 0.0, 1.0);
  float rough = clamp(roughness, 0.045, 1.0);
  float NdotV = max(dot(N, V), 1e-3);

  // 金属度：非金属 F0 = 0.04，金属 F0 = albedo
  vec3 F0 = mix(vec3(0.04), albedo, metallic);

  vec3 diffuseSum = vec3(0.0);
  vec3 specularSum = vec3(0.0);

  for (int i = 0; i < 4; i++) {
    vec4 colorIntensity = uLightColor[i];
    if (colorIntensity.a <= 0.0) continue;

    vec4 dirPos = uLightDirPos[i];
    vec3 L;
    float attenuation = 1.0;

    if (dirPos.w < 0.5) {
      // 平行光：xyz 已是「指向光源」的单位向量
      L = normalize(dirPos.xyz);
    } else {
      // 点光：xyz 是位置
      vec3 toLight = dirPos.xyz - vWorldPos;
      float dist = length(toLight);
      L = toLight / max(dist, 0.0001);

      float range = uLightParams[i].x;
      float decay = uLightParams[i].y;
      if (range > 0.0) {
        // 平滑截断，避免范围边界出现硬边
        float ratio = clamp(1.0 - pow(dist / range, 4.0), 0.0, 1.0);
        attenuation = ratio * ratio / (1.0 + decay * dist * dist);
      } else {
        attenuation = 1.0 / (1.0 + decay * dist * dist);
      }
    }

    float NdotL = max(dot(N, L), 0.0);
    if (NdotL <= 0.0) continue;

    vec3 radiance = colorIntensity.rgb * colorIntensity.a * attenuation;
#ifdef USE_SHADOWS
    // 只有主平行光投射级联阴影（矩阵按该光方向拟合）；其余平行光作补光不受阴影影响
    if (dirPos.w < 0.5 && abs(float(i) - uShadowLightIndex) < 0.5) {
      radiance *= mix(1.0, calculateShadow(vWorldPos, N, NdotL), uShadowParams.y);
    }
#endif
    vec3 H = normalize(L + V);
    float NdotH = max(dot(N, H), 0.0);
    float VdotH = max(dot(V, H), 0.0);

    // Cook-Torrance 直接光
    vec3 F = fresnelSchlick(VdotH, F0);
    float D = distributionGGX(NdotH, rough);
    float G = geometrySmith(NdotV, NdotL, rough);
    vec3 specular = (D * G * F) / max(4.0 * NdotV * NdotL, 1e-4);

    // 能量守恒：被反射的部分不再参与漫反射
    vec3 kD = (vec3(1.0) - F) * (1.0 - metallic);
    diffuseSum += kD * albedo / PI * radiance * NdotL;
    specularSum += specular * radiance * NdotL;
  }

  // 半球环境辐照度：天空色朝上、地面色朝下（受环境光滑杆控制）
  float up = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 irradiance = mix(uEnvGroundColor, uEnvSkyColor, up);
  vec3 ambientDiffuse = albedo * (1.0 - metallic) * irradiance * (uAmbient.rgb * uAmbient.a) * 2.0;

  // 环境镜面反射：按反射向量采样，F0 + 粗糙度驱动的菲涅尔
  vec3 R = reflect(-V, N);
  vec3 envColor = sampleEnvironment(R, rough);
  vec3 envFresnel = F0 + (max(vec3(1.0 - rough), F0) - F0) * pow(1.0 - NdotV, 5.0);
  vec3 ambientSpecular = envColor * envFresnel * uEnvIntensity;

#ifdef USE_SSAO
  // 环境光遮蔽：接缝与角落变暗，漫反射全量、镜面按比例衰减
  float aoSample = texture2D(uAOTexture, gl_FragCoord.xy / uAOParams.xy).r;
  float ao = 1.0 - (1.0 - aoSample) * uAOParams.z;
  irradiance *= ao;
  ambientDiffuse *= ao;
  ambientSpecular *= mix(1.0, ao, 0.6);
#endif

  vec3 color = diffuseSum + specularSum + ambientDiffuse + ambientSpecular
    + emissive * uEmissiveIntensity;

  // 曝光 → ACES 色调映射 → sRGB 输出
  color *= uExposure;
  color = acesFilm(color);
  color = pow(color, vec3(1.0 / 2.2));

  // 平面反射：镜像视图按屏幕坐标采样（反射图已经是 LDR sRGB，色调映射后直接叠加）
  if (uReflectionParams.z > 0.001) {
    vec2 rUv = gl_FragCoord.xy / uReflectionParams.xy;
    float rFresnel = F0.x + (1.0 - F0.x) * pow(1.0 - NdotV, 5.0);
    color += texture2D(uReflectionMap, rUv).rgb
      * (rFresnel * uReflectionParams.z * (1.0 - rough * 0.7));
  }

  // 距离雾
  if (uFogFar > 0.0) {
    float dist = length(uCameraPos - vWorldPos);
    float fogFactor = smoothstep(uFogNear, uFogFar, dist);
    color = mix(color, uFogColor, fogFactor);
  }

  gl_FragColor = vec4(color, opacity);

#ifdef ALPHA_MASK
  if (gl_FragColor.a < uAlphaCutoff) discard;
#endif
}
`;
export const VERT_UNLIT = `
precision highp float;

attribute vec3 aPosition;
attribute vec2 aUv;

uniform mat4 uModel;
uniform mat4 uViewProjection;

varying vec2 vUv;

void main() {
  vUv = aUv;
  gl_Position = uViewProjection * uModel * vec4(aPosition, 1.0);
}
`;
export const FRAG_UNLIT = `
precision highp float;

varying vec2 vUv;

uniform vec3 uBaseColor;
uniform float uOpacity;

void main() {
  gl_FragColor = vec4(pow(uBaseColor, vec3(1.0 / 2.2)), uOpacity);
}
`;
export const FRAG_XRAY = `
precision highp float;

varying vec3 vWorldPos;
varying vec3 vNormal;

uniform vec3 uBaseColor;
uniform vec3 uEmissive;
uniform float uEmissiveIntensity;
uniform float uOpacity;
uniform vec3 uCameraPos;

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCameraPos - vWorldPos);

  // 视角与法线夹角越大越接近轮廓；abs 让背面同样发光（关闭了面剔除）
  float facing = abs(dot(N, V));
  float rim = pow(1.0 - clamp(facing, 0.0, 1.0), 2.2);

  vec3 body = pow(uBaseColor, vec3(1.0 / 2.2)) * 0.45;
  vec3 edge = pow(uEmissive, vec3(1.0 / 2.2)) * uEmissiveIntensity;
  vec3 color = body + edge * rim;

  // 本体保持很低的不透明度，轮廓处补足亮度，叠加半透明层后仍能看清内部结构
  float alpha = clamp(uOpacity + rim * uEmissiveIntensity * 0.62, 0.0, 1.0);

  gl_FragColor = vec4(color, alpha);
}
`;
export const VERT_SKYBOX = `
precision highp float;

attribute vec3 aPosition;

uniform mat4 uViewProjection;

varying vec3 vDir;

void main() {
  vDir = aPosition;
  // 直接把位置当作方向，配合 z = w 让其始终位于远平面
  vec4 pos = uViewProjection * vec4(aPosition, 1.0);
  gl_Position = pos.xyww;
}
`;
export const FRAG_SKYBOX = `
precision highp float;

varying vec3 vDir;

uniform vec3 uTopColor;
uniform vec3 uBottomColor;

void main() {
  vec3 dir = normalize(vDir);
  float t = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 color = mix(uBottomColor, uTopColor, pow(t, 0.8));
  gl_FragColor = vec4(color, 1.0);
}
`;
export const FRAG_DEPTH_DEBUG = `
precision highp float;
uniform float uNear;
uniform float uFar;
varying vec3 vWorldPos;
void main() {
  float d = gl_FragCoord.z;
  gl_FragColor = vec4(vec3(d), 1.0);
}
`;
export const VERT_OVERLAY = `
precision highp float;

attribute vec3 aPosition;

uniform mat4 uModel;
uniform mat4 uViewProjection;
uniform float uPointSize;

void main() {
  gl_Position = uViewProjection * uModel * vec4(aPosition, 1.0);
  gl_PointSize = uPointSize;
}
`;
export const FRAG_OVERLAY = `
precision highp float;

uniform vec3 uBaseColor;
uniform float uOpacity;

void main() {
  gl_FragColor = vec4(pow(uBaseColor, vec3(1.0 / 2.2)), uOpacity);
}
`;
export const FRAG_NORMAL = `
precision highp float;

varying vec3 vNormal;

uniform float uOpacity;

void main() {
  // +X 偏红、+Y 偏绿、+Z 偏蓝，标准法线调试配色
  vec3 normalColor = normalize(vNormal) * 0.5 + 0.5;
  gl_FragColor = vec4(normalColor, uOpacity);
}
`;
export const VERT_ALGORITHM = `
precision highp float;

attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec2 aUv;
#ifdef USE_VERTEX_COLOR
attribute vec3 aColor;
#endif
#ifdef USE_NORMAL_MAP
attribute vec4 aTangent;
#endif

uniform mat4 uModel;
uniform mat4 uViewProjection;
uniform mat3 uNormalMatrix;
uniform float uAlgoTime;
uniform float uAlgoDx;
uniform float uAlgoDy;
uniform float uAlgoI;
uniform float uAlgoX1;
uniform float uAlgoGain;

varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec2 vUv;
#ifdef USE_VERTEX_COLOR
varying vec3 vColor;
#endif
#ifdef USE_NORMAL_MAP
varying vec3 vTangent;
varying vec3 vBitangent;
#endif

void main() {
  vec3 displaced = aPosition;
  float dx = uAlgoDx;
  float dy = max(abs(uAlgoDy), 1e-3);
  float px = aPosition.x;
  float py = aPosition.y;
  float pz = aPosition.z;
  float timeValue = max(mod(uAlgoTime, 12.0), 1.0);
  float ratio = dx / dy;
  float waves = (dx + dy) / 180.0 + (px + py) / timeValue;
  float envelope = 1.0 + cos(3.14159265 * (pz + px + py) / 180.0);
  float numerator = ratio * uAlgoI * (uAlgoX1 + 1.0) * waves * envelope;
  float denominator = 2.0e5 * (px + py) - numerator;
  float y1 = abs(denominator) < 1e-4 ? 0.0 : numerator / denominator;
  displaced.y += clamp(y1 * uAlgoGain, -0.45, 0.45);

  vec4 worldPos = uModel * vec4(displaced, 1.0);
  vWorldPos = worldPos.xyz;
  vNormal = normalize(uNormalMatrix * aNormal);
  vUv = aUv;
#ifdef USE_VERTEX_COLOR
  vColor = aColor;
#endif
#ifdef USE_NORMAL_MAP
  vTangent = normalize(uNormalMatrix * aTangent.xyz);
  vBitangent = normalize(cross(vNormal, vTangent) * aTangent.w);
#endif
  gl_Position = uViewProjection * worldPos;
}
`;
export const FRAG_ROUGHCAST = `
precision highp float;

varying vec3 vWorldPos;
varying vec3 vNormal;

uniform vec3 uCameraPos;
uniform float uOpacity;

float hash(vec3 p) {
  return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
}

float valueNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = hash(i);
  float n100 = hash(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash(i + vec3(1.0, 1.0, 1.0));
  return mix(
    mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
    mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
    f.z
  );
}

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCameraPos - vWorldPos);

  // 水泥底色：两层噪声形成斑驳质感
  float grain = valueNoise(vWorldPos * 2.4) * 0.6 + valueNoise(vWorldPos * 9.0) * 0.4;
  vec3 base = mix(vec3(0.46, 0.45, 0.42), vec3(0.72, 0.71, 0.67), grain);

  // 简易定向光 + 半球环境
  float diffuse = clamp(dot(N, normalize(vec3(0.35, 0.85, 0.4))) * 0.6 + 0.45, 0.0, 1.0);
  vec3 color = base * diffuse;

  // 施工放样网格：世界坐标每 1 单位一条亮线
  vec3 gridCoord = abs(fract(vWorldPos) - 0.5);
  float gridLine = 1.0 - smoothstep(0.0, 0.022, min(min(gridCoord.x, gridCoord.y), gridCoord.z));
  // 每 5 单位一条主网格线
  vec3 majorCoord = abs(fract(vWorldPos / 5.0) - 0.5);
  float majorLine = 1.0 - smoothstep(0.0, 0.004, min(min(majorCoord.x, majorCoord.y), majorCoord.z));
  color = mix(color, vec3(0.78, 0.88, 0.95), gridLine * 0.10 + majorLine * 0.16);

  // 菲涅尔描边：强化毛坯体的轮廓与结构关系
  float rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.2);
  color += vec3(0.32, 0.5, 0.58) * rim * 0.4;

  gl_FragColor = vec4(color, uOpacity);
}
`;
export const VERT_PREPASS = `
precision highp float;

attribute vec3 aPosition;
attribute vec3 aNormal;

uniform mat4 uModel;
uniform mat4 uViewProjection;
uniform mat3 uNormalMatrix;

varying vec3 vNormal;

void main() {
  vNormal = normalize(uNormalMatrix * aNormal);
  gl_Position = uViewProjection * uModel * vec4(aPosition, 1.0);
}
`;
export const FRAG_DEPTH_PREPASS = `
precision highp float;

varying vec3 vNormal; // 与法线预通道共用顶点着色器，此处忽略

vec4 packDepth(float v) {
  vec4 enc = vec4(1.0, 255.0, 65025.0, 16581375.0) * v;
  enc = fract(enc);
  enc -= enc.yzww * vec4(1.0 / 255.0, 1.0 / 255.0, 1.0 / 255.0, 0.0);
  return enc;
}

void main() {
  gl_FragColor = packDepth(gl_FragCoord.z);
}
`;
export const FRAG_NORMAL_PREPASS = `
precision highp float;

varying vec3 vNormal;

void main() {
  gl_FragColor = vec4(normalize(vNormal) * 0.5 + 0.5, 1.0);
}
`;
export const VERT_FULLSCREEN = `
precision highp float;

attribute vec3 aPosition;

varying vec2 vUv;

void main() {
  vUv = aPosition.xy * 0.5 + 0.5;
  gl_Position = vec4(aPosition.xy, 0.0, 1.0);
}
`;
export const FRAG_SSAO = `
precision highp float;

varying vec2 vUv;

uniform sampler2D uDepthTexture;
uniform sampler2D uNormalTexture;
uniform mat4 uProj;
uniform mat4 uInvProj;
uniform mat4 uView;
uniform vec4 uSSAOParams; // x = 采样半径(米), y = 输出强度基准, z = 屏幕宽, w = 屏幕高

float unpackDepth(vec4 rgba) {
  return dot(rgba, vec4(1.0, 1.0 / 255.0, 1.0 / 65025.0, 1.0 / 16581375.0));
}

/** 屏幕坐标 → 视图空间位置（兼容透视/正交） */
vec3 viewPosFromUv(vec2 uv) {
  float d = unpackDepth(texture2D(uDepthTexture, uv));
  float ndcZ = clamp(d * 2.0 - 1.0, -1.0, 1.0);
  vec4 view = uInvProj * vec4(uv * 2.0 - 1.0, ndcZ, 1.0);
  return view.xyz / view.w;
}

void main() {
  float centerDepth = unpackDepth(texture2D(uDepthTexture, vUv));
  // 背景（未被任何几何覆盖）直接输出无遮蔽
  if (centerDepth >= 0.99999) {
    gl_FragColor = vec4(1.0);
    return;
  }

  vec3 centerView = viewPosFromUv(vUv);
  vec3 worldNormal = texture2D(uNormalTexture, vUv).xyz * 2.0 - 1.0;
  vec3 N = normalize((uView * vec4(worldNormal, 0.0)).xyz);
  // 与 N 尽量不平行的辅助轴，避免地板（N≈+Y）时叉积退化为零
  vec3 helper = abs(N.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 right = normalize(cross(helper, N));
  vec3 up = cross(N, right);

  float radius = uSSAOParams.x;
  const int SSAO_SAMPLES = 12;
  float rot = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831853;
  float occlusion = 0.0;

  for (int i = 0; i < SSAO_SAMPLES; i++) {
    float fi = float(i);
    float angle = fi * 2.3999632 + rot;
    float tent = sqrt((fi + 0.5) / float(SSAO_SAMPLES));
    vec2 disk = vec2(cos(angle), sin(angle)) * tent * radius;
    // 半球高度错开，低纬度采样探测近距接缝、高纬度探测角落
    float height = (fract(fi * 0.61803399 + rot * 0.159) * 0.75 + 0.15) * radius;
    vec3 sampleView = centerView + right * disk.x + up * disk.y - N * height;

    vec4 projected = uProj * vec4(sampleView, 1.0);
    if (projected.w <= 0.0) continue;
    vec2 sampleUv = projected.xy / projected.w * 0.5 + 0.5;
    if (sampleUv.x < 0.0 || sampleUv.x > 1.0 || sampleUv.y < 0.0 || sampleUv.y > 1.0) continue;

    float sampleDepth = unpackDepth(texture2D(uDepthTexture, sampleUv));
    if (sampleDepth >= 0.99999) continue; // 背景不遮蔽
    vec3 surfaceView = viewPosFromUv(sampleUv);

    // 采样点在可见表面之后（视深更负）→ 被遮挡
    float delta = -(sampleView.z - surfaceView.z);
    if (delta > 0.0) {
      occlusion += clamp(delta / (radius * 2.0), 0.0, 1.0) * (1.0 - tent * 0.55) * (0.35 + 0.65 * max(-N.z, 0.0));
    }
  }

  float ao = clamp(1.0 - occlusion / float(SSAO_SAMPLES) * 2.6, 0.0, 1.0);
  gl_FragColor = vec4(ao);
}
`;
export const FRAG_SSAO_BLUR = `
precision highp float;

varying vec2 vUv;

uniform sampler2D uAOTexture;
uniform vec4 uBlurParams; // x = 纹素宽, y = 纹素高, z = 混合原值比例

void main() {
  float sum = texture2D(uAOTexture, vUv).r;
  float total = 1.0;
  vec2 off = vec2(0.0);
  for (int i = 1; i <= 4; i++) {
    off = vec2(float(i), 0.0) * uBlurParams.xy * 1.6;
    sum += texture2D(uAOTexture, vUv + off).r;
    sum += texture2D(uAOTexture, vUv - off).r;
    total += 2.0;
    off = vec2(0.0, float(i)) * uBlurParams.xy * 1.6;
    sum += texture2D(uAOTexture, vUv + off).r;
    sum += texture2D(uAOTexture, vUv - off).r;
    total += 2.0;
  }
  gl_FragColor = vec4(vec3(clamp(sum / total, 0.0, 1.0)), 1.0);
}
`;
export const VERT_POINTCLOUD = `
precision highp float;

attribute vec3 aPosition;
#ifdef USE_VERTEX_COLOR
attribute vec3 aColor;
varying vec3 vColor;
#endif

uniform mat4 uModel;
uniform mat4 uViewProjection;
uniform float uPointSize;
uniform float uPointScale;

void main() {
  vec4 world = uModel * vec4(aPosition, 1.0);
  vec4 viewPos = uViewProjection * world;
  gl_Position = viewPos;
  // 透视衰减：w 为裁剪空间深度，限制下限避免爆点；uPointScale 由材质 uniforms 提供
  float w = max(viewPos.w, 0.001);
  float attenuation = clamp(uPointScale / w, 0.35, 3.0);
  gl_PointSize = clamp(uPointSize * attenuation, 1.0, 24.0);
#ifdef USE_VERTEX_COLOR
  vColor = aColor;
#endif
}
`;
export const FRAG_POINTCLOUD = `
precision highp float;

#ifdef USE_VERTEX_COLOR
varying vec3 vColor;
#endif

uniform vec3 uBaseColor;
uniform vec3 uEmissive;
uniform float uEmissiveIntensity;
uniform float uOpacity;

void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(uv, uv);
  if (r2 > 1.0) discard;
  float glow = pow(1.0 - r2, 1.8);
#ifdef USE_VERTEX_COLOR
  vec3 tint = vColor;
#else
  vec3 tint = uBaseColor;
#endif
  vec3 rgb = (tint + uEmissive * uEmissiveIntensity) * glow;
  gl_FragColor = vec4(pow(clamp(rgb, 0.0, 1.0), vec3(1.0 / 2.2)), glow * uOpacity);
}
`;
export const ShaderLib = {
  pointcloud: { vertex: VERT_POINTCLOUD, fragment: FRAG_POINTCLOUD },
  standard: { vertex: VERT_STANDARD, fragment: FRAG_STANDARD },
  xray: { vertex: VERT_STANDARD, fragment: FRAG_XRAY },
  normal: { vertex: VERT_STANDARD, fragment: FRAG_NORMAL },
  algorithm: { vertex: VERT_ALGORITHM, fragment: FRAG_STANDARD },
  roughcast: { vertex: VERT_STANDARD, fragment: FRAG_ROUGHCAST },
  unlit: { vertex: VERT_UNLIT, fragment: FRAG_UNLIT },
  skybox: { vertex: VERT_SKYBOX, fragment: FRAG_SKYBOX },
  overlay: { vertex: VERT_OVERLAY, fragment: FRAG_OVERLAY },
  prepass: { vertex: VERT_PREPASS, fragment: FRAG_DEPTH_PREPASS },
  prepassNormal: { vertex: VERT_PREPASS, fragment: FRAG_NORMAL_PREPASS },
  ssao: { vertex: VERT_FULLSCREEN, fragment: FRAG_SSAO },
  ssaoBlur: { vertex: VERT_FULLSCREEN, fragment: FRAG_SSAO_BLUR }
} as const;
export type ShaderKey = keyof typeof ShaderLib;