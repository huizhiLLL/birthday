import {
  AdditiveBlending, BackSide, Color, CylinderGeometry, DataTexture, DirectionalLight, DoubleSide,
  FogExp2, HemisphereLight, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, PointLight,
  RGBAFormat, Scene, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, TextureLoader,
  Vector3, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { gsap } from 'gsap';
import { createCameraOrbit } from './orbit.js';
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

  const tower = model.getObjectByName('Lighthouse');
  const towerMaterials = new Set();
  tower?.traverse(object => {
    if (!object.isMesh) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach(material => towerMaterials.add(material));
  });
  const glass = [...towerMaterials].find(material => material.name === 'Lantern panes');
  model.traverse(object => {
    if (!object.isMesh) return;
    const material = object.material;
    if (material.name === 'coastal_cliff_02') {
      material.roughness = .87;
      material.color.set('#c7cfcb');
      if (material.normalMap) material.normalScale.setScalar(.72);
    }
  });

  const daylight = new HemisphereLight('#d4e3f1', '#8c9da4', .85);
  const moon = new DirectionalLight('#d7e9ff', 1.26);
  moon.position.set(-22, 14, 20);
  const ridgeLight = new DirectionalLight('#ecc5a0', 0);
  ridgeLight.position.set(14, 14, -23);
  const practical = new PointLight('#ffc788', 11, 33, 1.65);
  practical.position.copy(lamp).add(new Vector3(0, .15, 1.06));
  scene.add(daylight, moon, ridgeLight, practical);

  const uLight = { value: 0 };
  const uTime = { value: 0 };
  const uHorizon = { value: scene.fog.color };
  const uReveal = { value: 1 };
  const sky = new Mesh(new SphereGeometry(1050, 32, 18), new ShaderMaterial({
    uniforms: { uLight, uTime, uHorizon }, vertexShader: skyVertex, fragmentShader: skyFragment,
    side: BackSide, depthWrite: false, toneMapped: false, fog: false,
  }));
  sky.renderOrder = -2;
  scene.add(sky);

  const mirror = gl.getExtension('EXT_color_buffer_float') ? new Reflector(new PlaneGeometry(1, 1), {
    clipBias: .002, multisample: 0,
  }) : null;
  const worldToMirror = new Matrix4();
  const reflectionMatrix = new Matrix4();
  if (mirror) {
    mirror.rotation.x = -Math.PI / 2;
    mirror.updateMatrixWorld();
    worldToMirror.copy(mirror.matrixWorld).invert();
  }
  const ocean = new Mesh(waterGrid(), new ShaderMaterial({
    uniforms: {
      uLight, uTime, uHorizon, uReveal, uShore: { value: shore }, uLamp: { value: lamp },
      uReflection: { value: mirror?.getRenderTarget().texture ?? shore },
      uReflectionMatrix: { value: reflectionMatrix }, uHasReflection: { value: mirror ? 1 : 0 },
    },
    vertexShader: seaVertex, fragmentShader: seaFragment, toneMapped: false,
  }));
  scene.add(ocean);

  const beamMaterial = new ShaderMaterial({
    uniforms: { uStrength: { value: 0 }, uTime }, vertexShader: beamVertex, fragmentShader: beamFragment,
    transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, forceSinglePass: true, toneMapped: false,
  });
  const beamLength = 72;
  const beam = new Mesh(new CylinderGeometry(8.4, .13, beamLength, 36, 1, true), beamMaterial);
  beam.renderOrder = 2;
  const glow = new Sprite(new SpriteMaterial({ map: glowTexture(), color: '#ffc674', transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending }));
  glow.renderOrder = 3;
  glow.position.copy(lamp);
  scene.add(beam, glow);

  const pose = { radius: 47.4, height: 6.7, target: 10.1, sweep: .08, shift: 0 };
  const shot = gsap.timeline({ paused: true }).to(pose, {
    radius: 25.7, height: 8.3, target: 9.05, sweep: .63, shift: .14, duration: 1, ease: 'sine.inOut',
  });
  const marker = { x: 0, y: 0, horizon: 0 };
  let width = 1;
  let height = 1;
  const cameraOrbit = createCameraOrbit();
  let cameraProgress = 0;
  let lastFrameTime;

  function resize(nextWidth, nextHeight) {
    width = nextWidth;
    height = nextHeight;
    camera.aspect = width / height;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.4, Math.sqrt(950_000 / (width * height))));
    renderer.setSize(width, height, false);
    const reflectionScale = Math.min(.65, 512 / Math.max(width, height));
    mirror?.getRenderTarget().setSize(Math.max(1, Math.round(width * reflectionScale)), Math.max(1, Math.round(height * reflectionScale)));
  }

  function render({ light, time, motion, reveal = 1, litOrbit = null }) {
    if (renderer.getContext().isContextLost()) return null;
    const portrait = camera.aspect < .94;
    if (lastFrameTime === undefined || time < lastFrameTime || !motion) cameraProgress = 0;
    const dt = Math.min(.12, Math.max(0, time - (lastFrameTime ?? time)));
    lastFrameTime = time;
    if (motion) cameraProgress += (light - cameraProgress) * (1 - Math.exp(-dt * 3.6));
    shot.progress(cameraProgress);
    camera.fov = portrait ? 44 : 40;
    const radius = pose.radius + (portrait ? 4 : 0);
    const azimuth = cameraOrbit(cameraProgress, dt, motion ? litOrbit : null);
    camera.position.set(Math.sin(azimuth) * radius, pose.height, Math.cos(azimuth) * radius);
    camera.lookAt(look.set(0, pose.target, 0));
    camera.updateProjectionMatrix();
    // Shift the lens without turning the camera or changing the perspective of the horizon.
    camera.projectionMatrix.elements[8] = (portrait ? -.29 : -.47) - pose.shift;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    sky.position.copy(camera.position);
    uLight.value = light;
    uTime.value = time;
    scene.fog.color.copy(nightMist).lerp(litMist, light);
    daylight.intensity = .65 + light * .82;
    moon.intensity = .58 + light * 1.17;
    ridgeLight.intensity = light * .79;
    const lampReveal = reveal * reveal;
    if (tower) {
      tower.visible = reveal > 0;
      for (const material of towerMaterials) {
        material.opacity = reveal;
        material.transparent = reveal < 1;
      }
    }
    uReveal.value = lampReveal;
    practical.intensity = lampReveal * (5 + light * 49);
    if (glass) {
      glass.emissive.set('#ffc778');
      glass.emissiveIntensity = .23 + light * 2.1;
    }
    heading.set(-.35 - pose.sweep - Math.sin(time * .42) * .17, -.022, -.88).normalize();
    beam.quaternion.setFromUnitVectors(vertical, heading);
    beam.position.copy(lamp).addScaledVector(heading, beamLength * .5 + .15);
    beamMaterial.uniforms.uStrength.value = lampReveal * (.012 + light * .50);
    glow.scale.setScalar(3.05 + light * 4.8);
    glow.material.opacity = lampReveal * (.29 + light * .47);
    if (mirror) {
      // Render the sky and coastline into the mirror without sampling the ocean itself.
      ocean.visible = false;
      try {
        mirror.onBeforeRender(renderer, scene, camera);
        reflectionMatrix.copy(mirror.material.uniforms.textureMatrix.value).multiply(worldToMirror);
      } finally {
        ocean.visible = true;
      }
    }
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
    mirror?.geometry.dispose();
    mirror?.dispose();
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
