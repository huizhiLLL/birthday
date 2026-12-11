import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { wheelbase, tireRadius, tireSection, rimInner, rimOuter, rimMarkRadius, sceneWidth, sceneHeight } from './illustration.js';

const enamel = new T.MeshPhysicalMaterial({
  color: 0x234740, roughness: .36, metalness: .28, clearcoat: .65, clearcoatRoughness: .24,
  iridescence: .48, iridescenceIOR: 1.35, iridescenceThicknessMinimum: 220, iridescenceThicknessMaximum: 330,
});
const rubber = new T.MeshStandardMaterial({ color: 0x17191a, roughness: .92 });
const carbon = new T.MeshStandardMaterial({ color: 0x222625, roughness: .56, metalness: .15 });
const darkMetal = new T.MeshStandardMaterial({ color: 0x222625, roughness: .43, metalness: .34 });
const silver = new T.MeshStandardMaterial({ color: 0xb9bfbb, roughness: .36, metalness: .36, side: T.DoubleSide });
const cageBlue = new T.MeshStandardMaterial({ color: 0x2564a1, roughness: .42 });
const plush = new T.MeshStandardMaterial({ color: 0x84a74f, roughness: .92 });
const plushBelly = new T.MeshStandardMaterial({ color: 0xb8c779, roughness: .95 });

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
    add,
    aero(from, to, width, endWidth, depth, material) {
      const a = vector(from), b = vector(to);
      const direction = b.clone().sub(a);
      const shape = new T.CylinderGeometry(endWidth, width, direction.length(), 12);
      const positions = shape.attributes.position;
      // Flatten the sides of the tapered section and round off the shoulders.
      for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i), z = positions.getZ(i);
        const radius = Math.hypot(x, z);
        if (!radius) continue;
        positions.setX(i, Math.sign(x) * Math.pow(Math.abs(x) / radius, .78) * radius);
        positions.setZ(i, Math.sign(z) * Math.pow(Math.abs(z) / radius, .55) * depth);
      }
      shape.computeVertexNormals();
      shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize()));
      shape.translate(...a.lerp(b, .5).toArray());
      add(shape, material);
    },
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

function decal(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * 6);
  canvas.height = Math.ceil(height * 6);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / width, canvas.height / height);
  paint(ctx);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map, alphaTest: .3 }));
}

function frameMark(text, from, to, z, width, height) {
  const mark = decal(width, height, ctx => {
    ctx.fillStyle = '#d9d1b4';
    ctx.font = `italic 900 ${height * .92}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, width / 2, height / 2, width - .5);
  });
  mark.position.set((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, z);
  mark.rotation.z = Math.atan2(to[1] - from[1], to[0] - from[0]);
  return mark;
}

function wheelMarks() {
  const diameter = tireRadius * 2;
  const marks = decal(diameter, diameter, ctx => {
    ctx.translate(tireRadius, tireRadius);
    ctx.fillStyle = '#f4f2eb';
    ctx.font = 'italic 800 4.2px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const word = 'Branta';
    const widths = Array.from(word, letter => ctx.measureText(letter).width + .38);
    const radius = rimMarkRadius;
    for (const start of [-.22, 1.84, 3.94]) {
      let angle = start - widths.reduce((sum, width) => sum + width, 0) / (2 * radius);
      Array.from(word).forEach((letter, i) => {
        const step = widths[i] / radius;
        ctx.save();
        ctx.rotate(angle + step / 2);
        ctx.fillText(letter, 0, -radius);
        ctx.restore();
        angle += step;
      });
    }
  });
  marks.position.z = 1.36;
  return marks;
}

function buildWheel() {
  const mesh = assembly();
  mesh.ring(tireRadius - tireSection, tireSection, [0, 0, 0], rubber);
  for (const side of [-1, 1]) {
    mesh.add(new T.RingGeometry(rimInner, rimOuter, 72).rotateY(side === 1 ? 0 : Math.PI).translate(0, 0, side * 1.25), carbon);
    mesh.ring(rimInner + .22, .32, [0, 0, side * 1.02], darkMetal);
  }
  mesh.rod([0, 0, -5.7], [0, 0, 5.7], 2.3, darkMetal);
  for (let spoke = 0; spoke < 28; spoke++) {
    const angle = spoke * Math.PI / 14;
    const side = spoke % 2 ? 1 : -1;
    const offset = angle + (spoke % 4 < 2 ? .66 : -.66);
    mesh.rod([3 * Math.cos(offset), 3 * Math.sin(offset), side * 4.2], [rimInner * Math.cos(angle), rimInner * Math.sin(angle), side * .9], .21, darkMetal);
  }
  const rotorZ = -4.45;
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    mesh.add(new T.RingGeometry(6.8, 8.7, 4, 1, angle, .39).translate(0, 0, rotorZ), silver);
    if (i % 2 === 0) {
      mesh.rod([2.1 * Math.cos(angle + .55), 2.1 * Math.sin(angle + .55), rotorZ],
        [7.9 * Math.cos(angle + .16), 7.9 * Math.sin(angle + .16), rotorZ], .53, silver);
    }
  }
  mesh.ring(8.54, .26, [0, 0, rotorZ], silver);
  mesh.rod([0, rimInner + .4, 0], [0, rimInner - 2.1, 0], .47, darkMetal);
  const wheel = mesh.group();
  wheel.add(wheelMarks());
  return wheel;
}

function addBottleCage(mesh, bottom, fork) {
  const direction = vector(fork).sub(vector(bottom)).normalize();
  const inward = new T.Vector3(-direction.y, direction.x, 0);
  const origin = vector(bottom).addScaledVector(direction, 12);
  const point = ([length, offset, width]) => origin.clone()
    .addScaledVector(direction, length).addScaledVector(inward, offset).setZ(width).toArray();

  mesh.aero(point([0, 5, 0]), point([16, 5, 0]), .65, .7, 1.45, carbon);
  for (const length of [3, 12]) {
    mesh.rod(point([length, 5.42, 0]), point([length, 5.84, 0]), .65, silver);
  }
  mesh.tube([[2, 5, 0], [0, 7.7, 0], [1.2, 13.1, 0], [3.9, 14, 0]].map(point), .86, cageBlue, 10);
  mesh.rod(point([1.2, 12.7, -3.25]), point([1.2, 12.7, 3.25]), .78, cageBlue);

  for (const side of [-1, 1]) {
    mesh.tube([
      [3, 5.4, side * 1.1], [3, 8, side * 3.7], [5.2, 12.1, side * 4.35],
      [10, 13.2, side * 4.35], [15.2, 11.6, side * 4.05], [17, 8.7, side * 2.95],
    ].map(point), .83, cageBlue, 15);
    mesh.rod(point([1.2, 12.7, side * 3.2]), point([5.2, 12.1, side * 4.35]), .66, cageBlue);
  }
}

function buildFrame() {
  const mesh = assembly();
  const bottom = [55, -5, 0], seat = [39, 51, 0], head = [88, 55, 0], fork = [93, 39, 0];
  mesh.aero(bottom, seat, 4.15, 2.85, 2.8, enamel);
  mesh.aero(seat, head, 2.35, 3.1, 2.55, enamel);
  mesh.aero(bottom, fork, 4.5, 5.45, 3.2, enamel);
  mesh.aero(fork, head, 4.25, 3.8, 3.25, enamel);
  for (const side of [-1, 1]) {
    mesh.aero([wheelbase, 0, side * 5.7], [94, 39, side * 3.5], 1.35, 3.05, 1.22, enamel);
    mesh.rod([0, 0, side * 5.8], [42.5, 39, side * 1.65], 1.02, enamel, 1.43);
    mesh.tube([[0, 0, side * 5.7], [23, -2, side * 6], [47, -5, side * 4], [55, -5, side * 2.5]], 1.47, enamel);
    mesh.tube([[36, 65, side * 2], [30, 67, side * 2.1], [44, 68, side * 1.5]], .63, darkMetal, 9);
  }
  mesh.aero(seat, [35, 66, 0], 2.25, 1.75, 1.5, carbon);
  mesh.oval([33, 69.25, 0], [8, 1.55, 4.35], rubber, -.07);
  mesh.oval([40.8, 68.8, 0], [6.1, 1.37, 2.03], rubber, -.073);
  mesh.rod(head, [86.1, 60, 0], 2.2, carbon, 1.85);
  mesh.aero([86.1, 60, 0], [97, 62, 0], 1.8, 1.65, 1.85, carbon);
  mesh.rod([97, 62, -10.4], [97, 62, 10.4], 1.28, carbon);
  for (const side of [-1, 1]) {
    const z = side * 10.4;
    mesh.tube([[97, 62, z], [104, 63, z], [108, 57, z], [106, 50, z], [100, 47.5, z], [94.5, 47.5, z]], 1.27, rubber);
    mesh.oval([106, 63.3, z], [2.65, 2.35, 1.68], rubber, -.4);
    mesh.tube([[107, 63, z], [110, 59, z], [109, 54, z]], .66, carbon, 8);
  }
  mesh.rod([55, -5, -7], [55, -5, 7], 2.65, darkMetal);
  mesh.ring(8.25, .68, [55, -5, 6.2], darkMetal);
  mesh.ring(6.15, .72, [55, -5, 6.6], carbon);
  mesh.ring(3.7, .76, [0, 0, 6.2], darkMetal);
  mesh.tube([[1, 3.8, 6.2], [27, 3.95, 6.2], [54, 3.3, 6.2], [63.6, -5, 6.2], [54, -13.5, 6.2], [26, -8.8, 6.2], [-1, -3.8, 6.2], [-3.6, .1, 6.2]], .48, darkMetal, 36, true);
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * .4;
    mesh.rod([55, -5, 6.55], [55 + 6.1 * Math.cos(angle), -5 + 6.1 * Math.sin(angle), 6.55], .75, darkMetal);
  }
  mesh.rod([55, -5, 7.3], [63, -15.2, 8.5], 1.26, darkMetal);
  mesh.rod([55, -5, -7.3], [47, 5.2, -8.5], 1.26, darkMetal);
  mesh.box([63, -15.2, 12], [6.6, 1.4, 6.6], carbon);
  mesh.box([47, 5.2, -12], [6.6, 1.4, 6.6], carbon);
  mesh.box([107, 5, -5], [3.7, 3.35, 2.75], darkMetal);
  mesh.box([2.4, 6.4, -4.7], [3.4, 3, 2.65], darkMetal);

  addBottleCage(mesh, bottom, fork);

  // The rider's lime-green mascot hangs below the stem on the drive side.
  mesh.tube([[94, 61, 2], [96, 57, 4.5], [93, 54, 6]], .47, carbon, 8);
  mesh.oval([93.2, 51.4, 5.8], [2.45, 2.55, 1.95], plush);
  mesh.oval([92.6, 47.1, 5.9], [1.65, 2.75, 1.55], plush, -.22);
  mesh.oval([92.7, 47.4, 7], [1.05, 1.67, .48], plushBelly, -.2);
  mesh.oval([91.8, 53.15, 6], [.72, .81, .67], plush);
  mesh.oval([94.65, 53, 6.1], [.72, .77, .67], plush);
  mesh.oval([91.1, 47.1, 6.25], [.68, 1.6, .65], plush, .55);
  mesh.oval([94.2, 46.5, 6.05], [.69, 1.53, .65], plush, -.53);
  mesh.oval([92.4, 50.95, 7.72], [.26, .33, .18], darkMetal);
  mesh.oval([94.1, 51.05, 7.65], [.26, .33, .18], darkMetal);

  const frame = mesh.group();
  frame.add(frameMark('XDS', [58, -1], [89, 34], 3.3, 34, 8.9));
  frame.add(frameMark('AD300', [62, 53], [85, 54.8], 2.64, 18, 4.4));
  return frame;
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
