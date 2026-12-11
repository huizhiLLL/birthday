import { cardPose, parked, sceneHeight, sceneMarkup, sceneWidth, stops, tireRadius, wheelbase } from './illustration.js';
import { hasAge } from './config.js';

const clamp = value => Math.max(0, Math.min(1, value));
const roadLevel = 571;
const bicycleWidth = wheelbase + 2 * tireRadius;
const bicycleHeight = 118;
const detailPositions = [[.88, 488], [.78, 465], [.81, 447], [.89, 470], [.85, 497]];

function cameraFraming(width, height) {
  const cover = Math.max(width / sceneWidth, height / sceneHeight);
  const visibleWidth = width / cover;
  const visibleHeight = height / cover;
  const scale = Math.min(1.82, visibleWidth * .74 / bicycleWidth, visibleHeight * .4 / bicycleHeight);
  return {
    x: visibleWidth * .1 + tireRadius * scale,
    y: roadLevel - tireRadius * scale,
    scale,
    drift: Math.min(19, visibleWidth * .055),
    visibleWidth,
  };
}

export function mountScene(svg, canvas, gift) {
  svg.innerHTML = sceneMarkup();
  const find = id => svg.querySelector(`#${id}`);
  const bike = find('bicycle');
  const rear = find('rear-wheel');
  const front = find('front-wheel');
  const shadow = find('bike-shadow');
  const details = [...svg.querySelectorAll('[data-station]')];
  const milePost = find('mile-post');
  const grain = find('road-grain');
  const layers = [
    [find('far-view'), .15],
    [find('field-view'), .32],
    [find('roadside-view'), .77],
    [find('foreground-view'), 1.05],
  ];
  find('mile-number').textContent = hasAge(gift.age) ? gift.age : '✦';

  let view;
  let pose = parked;
  let framing = cameraFraming(sceneWidth, sceneHeight);
  let currentDistance = 0;
  let currentMotion = 0;
  let entryProgress = 1;

  function show3d(available) {
    canvas.hidden = !available;
    bike.setAttribute('visibility', available ? 'hidden' : 'visible');
  }

  function paint(distance, inMotion = 0, entry = 1) {
    currentDistance = distance;
    currentMotion = inMotion;
    entryProgress = entry;
    for (const [layer, speed] of layers) layer.setAttribute('transform', `translate(${-distance * speed} 0)`);
    grain.setAttribute('patternTransform', `translate(${-(distance % 171)} 0)`);
    const { visibleWidth } = framing;
    const signMargin = 30 * Math.min(1, visibleWidth / 300);
    const bikeRight = framing.x + framing.drift + (wheelbase + tireRadius) * framing.scale;
    details.forEach((detail, index) => {
      const [anchor, ground] = detailPositions[index];
      const delta = distance - stops[index];
      const opacity = clamp(1 - Math.abs(delta) / 125);
      detail.setAttribute('opacity', opacity * (index === 0 ? entry : 1));
      if (!opacity) return;

      const scale = Math.min(1, visibleWidth / (index === 1 ? 350 : 300));
      const x = visibleWidth * anchor - delta * .35;
      if (index !== 3) {
        detail.setAttribute('transform', `translate(${x} ${ground}) scale(${scale})`);
        return;
      }

      const signX = Math.min(visibleWidth - signMargin, Math.max(signMargin, x));
      const signY = signX - signMargin > bikeRight
        ? ground
        : Math.min(ground, framing.y - (bicycleHeight - tireRadius) * framing.scale - 26 * scale - 4);
      detail.setAttribute('transform', `translate(${signX} ${signY}) scale(${scale})`);
      milePost.setAttribute('d', `M-1 12V${(530 - signY) / scale}`);
    });
    const lean = Math.sin(Math.PI * inMotion);
    const { scale } = framing;
    const entryOffset = (framing.x + (wheelbase + tireRadius) * scale + 12) * (1 - entry);
    const x = framing.x - entryOffset + lean * framing.drift;
    const y = framing.y - lean * 1.4;
    const rotation = (distance - entryOffset) / (tireRadius * scale) * 180 / Math.PI;
    pose = { x, y, scale, rotation };
    shadow.setAttribute('cx', x + wheelbase * scale / 2);
    shadow.setAttribute('cy', roadLevel);
    shadow.setAttribute('rx', bicycleWidth * scale * .48);
    shadow.setAttribute('ry', 6 * scale);
    bike.setAttribute('transform', `translate(${x} ${y}) scale(${pose.scale})`);
    rear.setAttribute('transform', `rotate(${rotation})`);
    front.setAttribute('transform', `rotate(${rotation})`);
    view?.render(pose);
  }

  function fitScene() {
    const { width, height } = svg.getBoundingClientRect();
    if (!width || !height) return;
    framing = cameraFraming(width, height);
    paint(currentDistance, currentMotion, entryProgress);
  }

  fitScene();
  if (typeof ResizeObserver === 'function') new ResizeObserver(fitScene).observe(svg);
  else window.addEventListener('resize', fitScene);

  // Load WebGL while the opening name is being written. The bicycle is already visible in SVG.
  const bikeReady = import('./bicycle-3d.js').then(({ createBicycleView }) => {
    view = createBicycleView(canvas, show3d);
    view.render(pose);
    show3d(true);
  }).catch(() => show3d(false));

  return {
    arrived(stage) { paint(stops[stage]); },
    enter(progress) { paint(stops[0], 0, 1 - (1 - progress) ** 2); },
    move(from, to, t) {
      const eased = t * t * (3 - 2 * t);
      paint(stops[from] + (stops[to] - stops[from]) * eased, eased);
    },
    async cardBicycle() {
      if (!view) {
        let timeout;
        await Promise.race([bikeReady, new Promise(resolve => { timeout = setTimeout(resolve, 900); })]);
        clearTimeout(timeout);
      }
      return view?.snapshot(cardPose) ?? null;
    },
  };
}
