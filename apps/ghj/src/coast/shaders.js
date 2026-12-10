const noise = /* glsl */ `
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
    mix(hash(i + vec2(0,1)), hash(i + 1.), f.x), f.y);
}
`;

export const skyVertex = /* glsl */ `
varying vec3 vDirection;
void main() {
  vDirection = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}
`;

export const skyFragment = /* glsl */ `
uniform float uLight;
uniform float uTime;
uniform vec3 uHorizon;
varying vec3 vDirection;
${noise}
void main() {
  vec3 ray = normalize(vDirection);
  float height = max(ray.y, 0.);
  vec3 zenith = mix(vec3(.011,.023,.044), vec3(.068,.125,.205), uLight);
  vec3 color = mix(uHorizon, zenith, 1. - exp(-height * 4.8));
  vec2 clouds = vec2(atan(ray.x, ray.z) * 5.5, height * 31.) + vec2(uTime * .016, 2.5);
  float vapor = noise2(clouds) * .56 + noise2(clouds * 2.13) * .29 + noise2(clouds * 4.32) * .15;
  float veil = smoothstep(.37,.76,vapor) * exp(-height * 2.3);
  color = mix(color, mix(vec3(.046,.076,.109),vec3(.18,.242,.32),uLight), veil * .48);
  vec2 starSpace = ray.xz / (1.15 + ray.y) * 215.;
  vec2 cell = floor(starSpace);
  float star = hash(cell + 63.);
  vec2 center = vec2(hash(cell + 7.),hash(cell + 12.)) * .63 + .185;
  float point = 1. - smoothstep(.02,.15,length(fract(starSpace) - center));
  color += vec3(.48,.62,.73) * point * smoothstep(.987,.9995,star) * smoothstep(.07,.25,height) * (1. - veil) * (1. - uLight * .58);
  float dawn = exp(-height * 13.) * smoothstep(-.1,.9,dot(ray.xz,vec2(.30,-.95)));
  float lowCloud = smoothstep(.43,.76,noise2(clouds * vec2(.71,2.4) + 7.));
  color += vec3(.18,.099,.048) * dawn * uLight * (.48 + .70 * lowCloud);
  color += vec3(.03,.057,.068) * exp(-height * 24.) * lowCloud;
  gl_FragColor = vec4(color,1.);
  #include <colorspace_fragment>
}
`;

const waves = /* glsl */ `
float wave(vec2 p, vec2 direction, float frequency, float speed, float time) {
  return dot(p,direction) * frequency + time * speed;
}
float swell(vec2 p, float time) {
  return sin(wave(p, vec2(.28,.96), .53, -1.24,time)) * .24
    + sin(wave(p,vec2(-.68,.74),.87,-1.47,time)) * .126
    + sin(wave(p,vec2(.62,.78),1.28,-1.61,time)) * .071;
}
`;

export const seaVertex = /* glsl */ `
varying vec3 vWorld;
uniform float uTime;
${waves}
void main() {
  vec3 p = position;
  p.y += swell(p.xz, uTime);
  vWorld = (modelMatrix * vec4(p,1.)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld,1.);
}
`;

export const seaFragment = /* glsl */ `
uniform sampler2D uShore;
uniform sampler2D uReflection;
uniform mat4 uReflectionMatrix;
uniform float uHasReflection;
uniform float uTime;
uniform float uLight;
uniform vec3 uHorizon;
uniform vec3 uLamp;
uniform float uReveal;
varying vec3 vWorld;
${noise}
${waves}
void main() {
  vec2 p = vWorld.xz;
  vec3 towardsEye = normalize(cameraPosition - vWorld);
  float range = distance(cameraPosition, vWorld);
  float lod = 1. - smoothstep(35., 190., range);
  float a = wave(p, vec2(.28,.96), .53, -1.24,uTime);
  float b = wave(p, vec2(-.68,.74),.87,-1.47,uTime);
  float c = wave(p, vec2(.62,.78),1.28,-1.61,uTime);
  vec2 slope = vec2(.28,.96) * cos(a) * .127 + vec2(-.68,.74) * cos(b) * .11 + vec2(.62,.78) * cos(c) * .09;
  float torsion = noise2(p * .69 + uTime * vec2(-.07,.12)) * 5.;
  vec2 rippleA = vec2(.23,.97);
  vec2 rippleB = vec2(-.61,.79);
  vec2 rippleC = vec2(.85,.52);
  float wind = .65 + .55 * noise2(p * .34 - uTime * vec2(.08,.18));
  float chop = dot(p,rippleA) * 5.7 + torsion - uTime * 3.6;
  float ripple = dot(p,rippleB) * 11.8 - torsion * .71 - uTime * 5.1;
  float fine = dot(p,rippleC) * 21. + torsion * 1.23 - uTime * 6.4;
  slope += wind * lod * (rippleA * cos(chop) * .079 + rippleB * cos(ripple) * .049);
  slope += rippleC * cos(fine) * .023 * (1. - smoothstep(27.,59.,range));
  vec3 normal = normalize(vec3(-slope.x,1.,-slope.y));
  float fresnel = .025 + .975 * pow(1.-clamp(dot(normal,towardsEye),0.,1.),5.);
  vec3 deep = mix(vec3(.013,.047,.072),vec3(.036,.115,.155),uLight);
  deep *= .86 + .25 * noise2(p * 1.15 + uTime * .09) + .07 * sin(c);
  vec3 sky = mix(vec3(.059,.119,.16),vec3(.14,.274,.33),uLight);
  vec3 reflectedColor = sky;
  if (uHasReflection > .5) {
    vec4 mirror = uReflectionMatrix * vec4(vWorld.x, 0., vWorld.z, 1.);
    vec2 uv = mirror.xy / max(.001,mirror.w);
    vec2 distortion = vec2(dot(slope, normalize(vec2(towardsEye.z,-towardsEye.x))), slope.y * .6 + slope.x * .4);
    uv += distortion * mix(.095,.018,smoothstep(12.,150.,range));
    vec2 inset = min(uv, 1. - uv);
    float edgeFade = smoothstep(.0,.065,min(inset.x,inset.y));
    vec3 sampleColor = texture2D(uReflection,clamp(uv,0.,1.)).rgb;
    reflectedColor = mix(sky, sampleColor * mix(vec3(.63,.82,.90),vec3(.91,.96,1.),uLight), edgeFade * .88);
  }
  vec3 color = mix(deep,reflectedColor,clamp(.11 + fresnel * .79,0.,1.));
  float moon = pow(max(dot(normal,normalize(vec3(-.38,.59,-.71) + towardsEye)),0.),47.);
  color += vec3(.048,.092,.103) * moon * (.61 + .42 * uLight);
  vec3 toLamp = normalize(uLamp - vWorld);
  float reflection = max(dot(normal,normalize(toLamp + towardsEye)),0.);
  float falloff = 1. / (1. + pow(distance(uLamp,vWorld)/31., 2.));
  vec2 lampToEye = normalize(cameraPosition.xz - uLamp.xz);
  float offAxis = dot(p - uLamp.xz, vec2(lampToEye.y,-lampToEye.x));
  float spread = 1.7 + distance(uLamp.xz,p) * .13;
  float streak = exp(-pow(abs(offAxis + sin(a + torsion) * .85) / spread, 2.));
  float glint = pow(reflection,84.) + .26 * pow(reflection,19.);
  color += vec3(1.,.61,.25) * glint * falloff * streak * uReveal * (.018 + 1.62 * uLight);

  vec2 shoreUV = (p + vec2(22.,12.)) / vec2(44.,24.);
  float shore = texture2D(uShore, shoreUV).r * 5.;
  float inside = step(0.,shoreUV.x) * step(shoreUV.x,1.) * step(0.,shoreUV.y) * step(shoreUV.y,1.);
  float phase = shore * 4.4 - uTime * 2. + noise2(p * 1.2) * 2.5 + sin(a) * .9;
  float band = smoothstep(.41,.97,sin(phase)) * exp(-shore*.71);
  float grain = noise2(p*6.3 + vec2(uTime*.38,-uTime*.29)) + noise2(p*14.1)*.29;
  float foam = inside * mix(band,1.,1.-smoothstep(.02,.45,shore)) * smoothstep(.36,.88,grain);
  float lace = smoothstep(.03,.19,abs(noise2(p * 11.4 + vec2(.16,-.26) * uTime) - .5));
  color = mix(color,vec3(.37,.60,.63) * (.72 + uLight * .32), foam * mix(.86,.36,lace));
  float haze = smoothstep(66.,530.,range);
  color = mix(color,uHorizon,haze);
  gl_FragColor = vec4(max(color,vec3(0.)),1.);
  #include <colorspace_fragment>
}
`;

export const beamVertex = /* glsl */ `
varying vec3 vLocal;
varying vec3 vNormalView;
varying vec3 vView;
void main() {
  vLocal = position;
  vNormalView = normalMatrix * normal;
  vec4 viewPosition = modelViewMatrix * vec4(position,1.);
  vView = -viewPosition.xyz;
  gl_Position = projectionMatrix * viewPosition;
}
`;

export const beamFragment = /* glsl */ `
uniform float uStrength;
uniform float uTime;
varying vec3 vLocal;
varying vec3 vNormalView;
varying vec3 vView;
${noise}
void main() {
  float along = clamp((vLocal.y + 36.) / 72.,0.,1.);
  float chord = abs(dot(normalize(vNormalView),normalize(vView)));
  float feather = smoothstep(.025,.77,chord);
  float falloff = (1. - smoothstep(.05,1.,along)) * smoothstep(0.,.025,along);
  float haze = noise2(vec2(vLocal.y * .17 + uTime * .12, vLocal.z * .44));
  float alpha = uStrength * falloff * feather * (.48 + .45 * haze);
  gl_FragColor = vec4(mix(vec3(1.,.83,.55),vec3(1.,.66,.34),along),alpha);
  #include <colorspace_fragment>
}
`;
