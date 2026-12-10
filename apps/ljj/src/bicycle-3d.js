import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { wheelbase, tireRadius, sceneWidth, sceneHeight } from './illustration.js';

const enamel = new T.MeshStandardMaterial({ color: 0x9c422c, metalness: .48, roughness: .29 });
const chrome = new T.MeshStandardMaterial({ color: 0xc1c4b6, metalness: .62, roughness: .29 });
const rubber = new T.MeshStandardMaterial({ color: 0x282923, roughness: .89 });
const sidewall = new T.MeshStandardMaterial({ color: 0xb6844c, roughness: .83 });
const leather = new T.MeshStandardMaterial({ color: 0x653a26, roughness: .77 });
const darkMetal = new T.MeshStandardMaterial({ color: 0x53514c, metalness: .5, roughness: .46 });
const brass = new T.MeshStandardMaterial({ color: 0xc89b58, metalness: .46, roughness: .38 });
const ivory = new T.MeshStandardMaterial({ color: 0xd7c095, roughness: .53 });

const vector = point => new T.Vector3(...point);

// Batch each rigid assembly by material so the moving model takes only a few draw calls.
function assembly() {
  const parts = new Map();
  function add(geometry, material) {
    if (geometry.index) {
      const indexed = geometry;
      geometry = indexed.toNonIndexed();
      indexed.dispose();
    }
    if (!parts.has(material)) parts.set(material, []);
    parts.get(material).push(geometry);
  }
  return {
    rod(from, to, width, material, endWidth = width) {
      const a = vector(from), b = vector(to);
      const direction = b.clone().sub(a);
      const shape = new T.CylinderGeometry(endWidth, width, direction.length(), 10);
      const rotation = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize());
      shape.applyQuaternion(rotation);
      shape.translate(...a.lerp(b, .5).toArray());
      add(shape, material);
    },
    tube(points, radius, material, segments = 20, closed = false) {
      const curve = new T.CatmullRomCurve3(points.map(vector), closed);
      add(new T.TubeGeometry(curve, segments, radius, 8, closed), material);
    },
    ring(radius, thickness, point, material) {
      add(new T.TorusGeometry(radius, thickness, 10, 96).translate(...point), material);
    },
    oval(point, size, material, tilt = 0) {
      add(new T.SphereGeometry(1, 20, 12).scale(...size).rotateZ(tilt).translate(...point), material);
    },
    box(point, size, material) {
      add(new T.BoxGeometry(...size).translate(...point), material);
    },
    group() {
      const group = new T.Group();
      for (const [material, shapes] of parts) {
        group.add(new T.Mesh(mergeGeometries(shapes), material));
        shapes.forEach(shape => shape.dispose());
      }
      return group;
    },
  };
}

function buildWheel() {
  const mesh = assembly();
  mesh.ring(tireRadius - 2.7, 2.7, [0, 0, 0], rubber);
  for (const side of [-1, 1]) {
    mesh.ring(38.4, 1.15, [0, 0, side * 1.95], sidewall);
    mesh.ring(36.6, .7, [0, 0, side * 2], chrome);
    mesh.ring(35.65, .58, [0, 0, side * 1.7], darkMetal);
    mesh.ring(3, .55, [0, 0, side * 4.6], chrome);
  }
  mesh.rod([0, 0, -5.7], [0, 0, 5.7], 2.1, chrome);
  for (let spoke = 0; spoke < 28; spoke++) {
    const angle = spoke * Math.PI / 14;
    const side = spoke % 2 ? 1 : -1;
    const offset = angle + (spoke % 4 < 2 ? .66 : -.66);
    mesh.rod([3 * Math.cos(offset), 3 * Math.sin(offset), side * 4.2], [35.75 * Math.cos(angle), 35.75 * Math.sin(angle), side * .5], .24, chrome);
  }
  mesh.rod([0, 36.5, 0], [0, 32.1, 0], .63, brass);
  mesh.oval([0, 40.5, 1.2], [1.35, .44, .5], ivory);
  return mesh.group();
}

function buildFrame() {
  const mesh = assembly();
  const bottom = [57, -5, 0], seat = [40, 53, 0], head = [88, 54, 0], fork = [92, 38, 0];
  mesh.rod([44, 39, 0], [38.5, 58, 0], 2, enamel);
  mesh.rod(seat, bottom, 1.88, enamel, 2.15);
  mesh.rod(seat, head, 1.7, enamel, 1.93);
  mesh.rod(fork, bottom, 2.3, enamel, 2.75);
  mesh.rod(fork, head, 2.65, enamel);
  for (const side of [-1, 1]) {
    mesh.tube([[88.5, 46, side * 2.3], [94, 35, side * 4.5], [100, 18, side * 5.8], [wheelbase, 0, side * 5.7]], 1.25, enamel);
    mesh.rod([0, 0, side * 5.8], [42.2, 47, side * 1.35], .93, enamel, 1.19);
    mesh.tube([[0, 0, side * 5.7], [23, -3, side * 6], [48, -5, side * 4], [57, -5, side * 2.5]], 1.12, enamel);
    mesh.tube([[37, 65, side * 2], [31, 67, side * 2.1], [45, 68, side * 1.5]], .63, chrome, 9);
  }
  mesh.rod([38.7, 55, 0], [35.5, 66, 0], 1.48, chrome);
  mesh.oval([34, 69.25, 0], [8.2, 1.75, 4.35], leather, -.07);
  mesh.oval([41.3, 68.8, 0], [5.6, 1.43, 2.03], leather, -.073);
  mesh.rod(head, [86.1, 63, 0], 1.41, chrome);
  mesh.rod([86.1, 63, 0], [96, 65.5, 0], 1.38, chrome);
  mesh.rod([96, 65.5, -10.4], [96, 65.5, 10.4], 1.04, chrome);
  for (const side of [-1, 1]) {
    const z = side * 10.4;
    mesh.tube([[96, 65.5, z], [103, 65, z], [107, 60, z], [106, 54, z], [99, 51, z], [94.5, 51, z]], 1.14, leather);
    mesh.oval([104, 63.3, z], [2.22, 1.95, 1.52], rubber, -.68);
    mesh.tube([[105, 63, z], [107.8, 60.5, z], [107, 55.9, z]], .56, chrome, 8);
  }
  mesh.tube([[102, 63, 8], [92, 65, 6], [82, 56, 4.4], [102, 20, 2]], .34, rubber);
  mesh.tube([[102, 63, -8], [84, 61, -6], [68, 56, -4], [40, 55, -3], [18, 42, -2]], .32, rubber);
  mesh.rod([57, -5, -7], [57, -5, 7], 2.65, chrome);
  mesh.ring(8.25, .68, [57, -5, 6.2], darkMetal);
  mesh.ring(6.15, .72, [57, -5, 6.6], chrome);
  mesh.ring(3.7, .76, [0, 0, 6.2], chrome);
  mesh.tube([[1, 3.8, 6.2], [27, 3.95, 6.2], [56, 3.3, 6.2], [65.6, -5, 6.2], [56, -13.5, 6.2], [26, -8.8, 6.2], [-1, -3.8, 6.2], [-3.6, .1, 6.2]], .48, darkMetal, 36, true);
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * .4;
    mesh.rod([57, -5, 6.55], [57 + 6.1 * Math.cos(angle), -5 + 6.1 * Math.sin(angle), 6.55], .62, chrome);
  }
  mesh.rod([57, -5, 7.3], [65, -15.2, 8.5], 1.06, chrome);
  mesh.rod([57, -5, -7.3], [49, 5.2, -8.5], 1.06, chrome);
  mesh.box([65, -15.2, 12], [6.6, 1.4, 6.6], darkMetal);
  mesh.box([49, 5.2, -12], [6.6, 1.4, 6.6], darkMetal);
  mesh.rod([84, 28, 0], [90, 36, 0], 2.37, ivory);
  mesh.oval([90.55, 47, 2.3], [1.2, 2.5, .65], brass, .19);
  return mesh.group();
}

export function createBicycleView(canvas, onAvailability) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  const pixelRatio = Math.min(1.65, Math.max(1.25, window.devicePixelRatio || 1));
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(sceneWidth, sceneHeight, false);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-sceneWidth / 2, sceneWidth / 2, sceneHeight / 2, -sceneHeight / 2, 1, 6500);
  camera.position.set(580, 480, 2520);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const root = new T.Group();
  const frame = buildFrame();
  const rear = buildWheel();
  const front = rear.clone();
  front.position.x = wheelbase;
  root.add(rear, front, frame);
  scene.add(root);
  scene.add(new T.HemisphereLight(0xfff3da, 0xa2a37b, 2.05));
  const sun = new T.DirectionalLight(0xffe3bd, 3.05);
  sun.position.set(-290, 620, 820);
  scene.add(sun);
  const rimLight = new T.DirectionalLight(0xf5f4e7, 1.2);
  rimLight.position.set(200, 160, -740);
  scene.add(rimLight);

  let active = true;
  let current;
  function render(pose) {
    current = pose;
    if (!active || renderer.getContext().isContextLost()) return;
    const { x, y, scale, rotation } = pose;
    root.position.set(x - sceneWidth / 2, sceneHeight / 2 - y, 0).applyQuaternion(camera.quaternion);
    root.scale.setScalar(scale);
    rear.rotation.z = front.rotation.z = -rotation * Math.PI / 180;
    renderer.render(scene, camera);
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    active = false;
    onAvailability(false);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    active = true;
    if (current) render(current);
    onAvailability(true);
  });
  return {
    render,
    snapshot(pose) {
      if (!active || renderer.getContext().isContextLost() || !current) return null;
      const saved = current;
      const copy = document.createElement('canvas');
      copy.width = canvas.width;
      copy.height = canvas.height;
      const context = copy.getContext('2d');
      if (!context) return null;
      render(pose);
      context.drawImage(canvas, 0, 0);
      render(saved);
      return copy;
    },
  };
}
