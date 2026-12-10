import {
  AdditiveBlending, BackSide, Color, CylinderGeometry, DataTexture, DirectionalLight, DoubleSide,
  FogExp2, HemisphereLight, Mesh, PerspectiveCamera, PlaneGeometry, PointLight,
  RGBAFormat, Scene, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, TextureLoader,
  Vector3, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { gsap } from 'gsap';
import headlandUrl from '../assets/coast/headland.glb?url';
import shoreUrl from '../assets/coast/shore.png?url';
import { beamFragment, beamVertex, seaFragment, seaVertex, skyFragment, skyVertex } from './shaders.js';

const lamp = new Vector3(0, 10.95, 0);
const vertical = new Vector3(0, 1, 0);
const look = new Vector3();
const lens = new Vector3();
const heading = new Vector3();
const nightMist = new Color().setRGB(.073, .128, .166);
const litMist = new Color().setRGB(.28, .375, .425);

function waterGrid() {
  const geometry = new PlaneGeometry(2, 2, 196, 196).rotateX(-Math.PI / 2);
  const vertices = geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i);
    const z = vertices.getZ(i);
    vertices.setXYZ(i, x * (50 + 730 * x * x), 0, z * (58 + 722 * z * z) + 16);
  }
  geometry.computeBoundingSphere();
  return geometry;
}

function glowTexture() {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) {
    const r = Math.hypot((col + 0.5) * 2 / size - 1, (row + 0.5) * 2 / size - 1);
    const i = (row * size + col) * 4;
    pixels[i] = pixels[i + 1] = pixels[i + 2] = 255;
    pixels[i + 3] = Math.round((.52 * Math.exp(-r * r * 25) + .48 * Math.exp(-r * 5.5)) * Math.max(0, 1 - r ** 4) * 255);
  }
  const map = new DataTexture(pixels, size, size, RGBAFormat);
  map.needsUpdate = true;
  return map;
}

export async function createCoast(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) throw new Error('WebGL 2 unavailable');
  const renderer = new WebGLRenderer({ canvas, context: gl });
  let shaderFailed = false;
  renderer.debug.onShaderError = (_gl, program, vertex, fragment) => {
    shaderFailed = true;
    if (import.meta.env.DEV) console.error('Coast shader:', gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment));
  };
  const scene = new Scene();
  scene.fog = new FogExp2(nightMist, .004);
  const camera = new PerspectiveCamera(42, 1, .3, 1550);
  scene.background = nightMist;

  let model;
  let shore;
  try {
    // allSettled lets the successful asset be disposed if the other one fails.
    const assets = await Promise.allSettled([
      new GLTFLoader().loadAsync(headlandUrl),
      new TextureLoader().loadAsync(shoreUrl),
    ]);
    model = assets[0].value?.scene;
    shore = assets[1].value;
    if (!model || !shore) throw new Error('Coast asset could not be loaded');
  } catch (error) {
    model?.traverse(object => { object.geometry?.dispose(); disposeMaterial(object.material); });
    shore?.dispose();
    renderer.dispose();
    throw error;
  }
  scene.add(model);
  shore.generateMipmaps = false;
  // The map is data, sampled bilinearly to hide the baked pixel grid.
  shore.minFilter = shore.magFilter;

  let glass;
  model.traverse(object => {
    if (!object.isMesh) return;
    const material = object.material;
    if (material.name === 'Lantern panes') glass = material;
    if (material.name === 'coastal_cliff_02') {
      material.roughness = .87;
      material.color.set('#c7cfcb');
      if (material.normalMap) material.normalScale.setScalar(.72);
    }
  });

  const daylight = new HemisphereLight('#d4e3f1', '#8c9da4', .85);
  const moon = new DirectionalLight('#d7e9ff', 1.26);
  moon.position.set(-19, 30, 15);
  const practical = new PointLight('#ffc788', 11, 33, 1.65);
  practical.position.copy(lamp).add(new Vector3(0, .15, 1.06));
  scene.add(daylight, moon, practical);

  const uLight = { value: 0 };
  const uTime = { value: 0 };
  const uPulse = { value: 0 };
  const uHorizon = { value: scene.fog.color };
  const sky = new Mesh(new SphereGeometry(1050, 32, 18), new ShaderMaterial({
    uniforms: { uLight, uTime, uPulse, uHorizon }, vertexShader: skyVertex, fragmentShader: skyFragment,
    side: BackSide, depthWrite: false, toneMapped: false, fog: false,
  }));
  sky.renderOrder = -2;
  scene.add(sky);

  const ocean = new Mesh(waterGrid(), new ShaderMaterial({
    uniforms: { uLight, uTime, uPulse, uHorizon, uShore: { value: shore }, uLamp: { value: lamp } },
    vertexShader: seaVertex, fragmentShader: seaFragment, toneMapped: false,
  }));
  scene.add(ocean);

  const beamMaterial = new ShaderMaterial({
    uniforms: { uStrength: { value: 0 } }, vertexShader: beamVertex, fragmentShader: beamFragment,
    transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, forceSinglePass: true, toneMapped: false,
  });
  const beam = new Mesh(new CylinderGeometry(6.2, .1, 52, 30, 1, true), beamMaterial);
  beam.renderOrder = 2;
  const glow = new Sprite(new SpriteMaterial({ map: glowTexture(), color: '#ffc674', transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending }));
  glow.renderOrder = 3;
  glow.position.copy(lamp);
  scene.add(beam, glow);

  const pose = { distance: 41, height: 6.7, x: 11, target: 10.1, sweep: .12 };
  const shot = gsap.timeline({ paused: true }).to(pose, {
    distance: 34, height: 7.15, x: 5.1, target: 10.85, sweep: .63, duration: 1, ease: 'sine.inOut',
  });
  const marker = { x: 0, y: 0, horizon: 0 };
  let width = 1;
  let height = 1;
  let cameraProgress = 0;
  let lastFrameTime;

  function resize(nextWidth, nextHeight) {
    width = nextWidth;
    height = nextHeight;
    camera.aspect = width / height;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.4, Math.sqrt(950_000 / (width * height))));
    renderer.setSize(width, height, false);
  }

  function render({ light, pulse, time, motion }) {
    if (renderer.getContext().isContextLost()) return null;
    const portrait = camera.aspect < .94;
    if (lastFrameTime === undefined || time < lastFrameTime || !motion) cameraProgress = 0;
    const dt = Math.min(.12, Math.max(0, time - (lastFrameTime ?? time)));
    lastFrameTime = time;
    if (motion) cameraProgress += (light - cameraProgress) * (1 - Math.exp(-dt * 3.6));
    shot.progress(cameraProgress);
    camera.fov = portrait ? 44 : 40;
    camera.position.set(pose.x, pose.height, pose.distance + (portrait ? 4 : 0));
    camera.lookAt(look.set(0, pose.target, 0));
    camera.updateProjectionMatrix();
    // Shift the lens without turning the camera or changing the perspective of the horizon.
    camera.projectionMatrix.elements[8] = portrait ? -.29 : -.47;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    sky.position.copy(camera.position);
    uLight.value = light;
    uTime.value = time;
    uPulse.value = pulse;
    scene.fog.color.copy(nightMist).lerp(litMist, light);
    daylight.intensity = .70 + light * .97 + pulse * .18;
    moon.intensity = .52 + light * 1.04 + pulse * .31;
    practical.intensity = 5 + light * 49 + pulse * 37;
    if (glass) {
      glass.emissive.set('#ffc778');
      glass.emissiveIntensity = .23 + light * 2.1 + pulse * 1.35;
    }
    heading.set(-.35 - pose.sweep - Math.sin(time * .42) * .17 - pulse * .29, -.022, -.88).normalize();
    beam.quaternion.setFromUnitVectors(vertical, heading);
    beam.position.copy(lamp).addScaledVector(heading, 26.15);
    beamMaterial.uniforms.uStrength.value = .013 + light * .29 + pulse * .24;
    glow.scale.setScalar(3.05 + light * 4.8 + pulse * 3.8);
    glow.material.opacity = .29 + light * .47 + pulse * .22;
    renderer.render(scene, camera);
    if (shaderFailed) return null;
    lens.copy(lamp).project(camera);
    marker.x = (lens.x * .5 + .5) * width;
    marker.y = (-lens.y * .5 + .5) * height;
    lens.set(-camera.position.x, 0, -camera.position.z).normalize().multiplyScalar(800).add(camera.position).project(camera);
    marker.horizon = (-lens.y * .5 + .5) * height;
    return marker;
  }

  function dispose() {
    shot.kill();
    scene.traverse(object => { object.geometry?.dispose(); disposeMaterial(object.material); });
    shore.dispose();
    renderer.dispose();
  }

  return { resize, render, dispose };
}

function disposeMaterial(material) {
  if (!material) return;
  material.map?.dispose();
  material.normalMap?.dispose();
  material.dispose();
}
