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
uniform float uPulse;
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
  color += vec3(.16,.073,.018) * dawn * uLight;
  color += vec3(.043,.029,.015) * uPulse * exp(-height * 5.4);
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
uniform float uTime;
uniform float uLight;
uniform float uPulse;
uniform vec3 uHorizon;
uniform vec3 uLamp;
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
  slope += lod * (vec2(.23,.97) * cos(dot(p,vec2(.2,1.))*7.1 + torsion - uTime * 4.4) *.069
    + vec2(-.61,.79) * cos(dot(p,vec2(-.6,.8))*13.7 + torsion - uTime*5.1) *.046);
  vec3 normal = normalize(vec3(-slope.x,1.,-slope.y));
  float fresnel = pow(1.-max(0.,dot(normal,towardsEye)),4.);
  vec3 deep = mix(vec3(.013,.047,.072),vec3(.043,.143,.18),uLight);
  vec3 sky = mix(vec3(.059,.119,.16),vec3(.14,.274,.33),uLight);
  vec3 color = mix(deep,sky,fresnel*.72);
  color *= .78 + .27 * noise2(p * 1.15 + uTime * .09) + .15 * sin(c);
  float moon = pow(max(dot(normal,normalize(vec3(-.38,.59,-.71) + towardsEye)),0.),47.);
  color += vec3(.048,.092,.103) * moon * (.61 + .42 * uLight);
  vec3 toLamp = normalize(uLamp - vWorld);
  float lamp = pow(max(dot(normal,normalize(toLamp + towardsEye)),0.),35.);
  float falloff = 1. / (1. + pow(distance(uLamp,vWorld)/22., 2.));
  float streak = exp(-abs((p.x - cameraPosition.x * p.y / max(1., cameraPosition.z))) * .34);
  color += vec3(1.,.57,.19) * lamp * falloff * streak * (.022 + 1.21 * uLight + .71 * uPulse);

  vec2 shoreUV = (p + vec2(22.,12.)) / vec2(44.,24.);
  float shore = texture2D(uShore, shoreUV).r * 5.;
  float inside = step(0.,shoreUV.x) * step(shoreUV.x,1.) * step(0.,shoreUV.y) * step(shoreUV.y,1.);
  float phase = shore * 4.4 - uTime * 2. + noise2(p * 1.2) * 2.5 + sin(a) * .9;
  float band = smoothstep(.41,.97,sin(phase)) * exp(-shore*.71);
  float grain = noise2(p*6.3 + vec2(uTime*.38,-uTime*.29)) + noise2(p*14.1)*.29;
  float foam = inside * mix(band,1.,1.-smoothstep(.02,.45,shore)) * smoothstep(.44,.94,grain);
  color = mix(color,vec3(.27,.49,.50) * (.72 + uLight * .32), foam * .88);
  float haze = smoothstep(66.,530.,range);
  color = mix(color,uHorizon,haze);
  gl_FragColor = vec4(max(color,vec3(0.)),1.);
  #include <colorspace_fragment>
}
`;

export const beamVertex = /* glsl */ `
varying vec3 vLocal;
void main() {
  vLocal = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
}
`;

export const beamFragment = /* glsl */ `
uniform float uStrength;
varying vec3 vLocal;
void main() {
  float along = clamp((vLocal.y + 26.) / 52.,0.,1.);
  float softness = 1. - smoothstep(.35,1.,abs(vLocal.z)/(0.09 + along*3.7));
  float alpha = uStrength * (1. - along) * (.16 + .84*softness) * (.97 - .21 * sin(along*12.));
  gl_FragColor = vec4(1.,.73,.37,alpha);
  #include <colorspace_fragment>
}
`;
