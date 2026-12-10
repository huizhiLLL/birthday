import { opening, route, sceneMarkup, stops } from './illustration.js';
import { hasAge } from './config.js';

const ns = 'http://www.w3.org/2000/svg';
const clamp = value => Math.max(0, Math.min(1, value));
const mix = (from, to, amount) => from + (to - from) * amount;
const ease = t => (1 - Math.cos(Math.PI * t)) / 2;
const after = (t, start, end) => clamp((t - start) / (end - start));

export function mountScene(svg, gift) {
  svg.innerHTML = '<g></g>';
  const world = svg.firstElementChild;
  world.innerHTML = sceneMarkup(gift.initials);
  const find = id => svg.querySelector(`#${id}`);
  const bike = find('bicycle');
  const rear = find('rear-wheel');
  const front = find('front-wheel');
  const frame = find('bike-frame');
  const shadow = find('bike-shadow');
  const pin = find('wheel-pin');
  const wash = find('paper-wash');
  const sign = find('milestone');
  const signature = find('signature');
  const tip = find('ink-tip');
  const type = find('ink-type');
  const typeWidth = 202;
  if (type) {
    type.textContent = gift.initials;
    type.setAttribute('textLength', typeWidth);
    type.setAttribute('lengthAdjust', 'spacingAndGlyphs');
    const clip = document.createElementNS(ns, 'clipPath');
    clip.setAttribute('id', 'initials-reveal');
    const rect = document.createElementNS(ns, 'rect');
    rect.setAttribute('x', '416');
    rect.setAttribute('y', '310');
    rect.setAttribute('height', '146');
    clip.append(rect);
    type.before(clip);
    type.setAttribute('clip-path', 'url(#initials-reveal)');
  }
  find('mile-number').textContent = hasAge(gift.age) ? gift.age : '✦';

  const parts = ['ink-lead', 'ink-letters', 'ink-exit'].map(id => {
    const path = find(id);
    const length = path?.getTotalLength() ?? 0;
    if (path) path.style.strokeDasharray = `${length} ${length}`;
    return { path, length };
  });
  const track = document.createElementNS(ns, 'path');
  track.setAttribute('d', route);
  track.setAttribute('visibility', 'hidden');
  svg.append(track);
  const length = track.getTotalLength();

  function trace(index, progress, follow) {
    const { path, length } = parts[index];
    if (path) {
      path.style.strokeDashoffset = length * (1 - progress);
      path.setAttribute('opacity', progress > 0 ? '1' : '0');
      if (follow) {
        const p = path.getPointAtLength(length * progress);
        tip.setAttribute('transform', `translate(${p.x} ${p.y})`);
      }
    } else if (type) {
      svg.querySelector('#initials-reveal rect').setAttribute('width', (typeWidth + 14) * progress);
      if (follow) tip.setAttribute('transform', `translate(${422 + typeWidth * progress} 435)`);
    }
  }

  function ride(progress) {
    const distance = length * progress;
    const point = track.getPointAtLength(distance);
    const next = track.getPointAtLength(distance + 3);
    const angle = Math.atan2(next.y - point.y, next.x - point.x) * 180 / Math.PI;
    const scale = mix(0.93, 0.56, progress / stops[4]);
    return { x: point.x, y: point.y, angle, scale, rotation: distance / (39 * scale) * 180 / Math.PI };
  }

  function place(pose) {
    const { x, y, angle, scale, rotation } = pose;
    const shift = pose.atAxle ? '' : 'translate(-36 -41)';
    bike.setAttribute('transform', `translate(${x} ${y}) rotate(${angle}) scale(${scale}) ${shift}`);
    rear.setAttribute('transform', `rotate(${rotation})`);
    front.setAttribute('transform', `rotate(${rotation})`);
  }

  function arrived(stage, progress = stops[stage]) {
    if (stage === 0) return intro(0);
    const drift = progress / stops[4];
    world.setAttribute('transform', `translate(${-12 * drift} ${-19 * drift}) scale(${1 + .03 * drift})`);
    place(ride(progress));
    for (const part of [frame, front]) part.setAttribute('opacity', '1');
    shadow.setAttribute('opacity', '.19');
    wash.setAttribute('opacity', '0');
    pin.setAttribute('opacity', '0');
    signature.setAttribute('opacity', '0');
    sign.setAttribute('opacity', String(ease(after(progress, stops[2], stops[3]))));
  }

  function intro(t) {
    world.removeAttribute('transform');
    const pullback = ease(after(t, .74, 1));
    const rotation = 360 * (1 - Math.pow(1 - after(t, 0, 0.23), 2.35));
    const start = ride(0);
    const angle = start.angle * Math.PI / 180;
    const axleX = start.x + start.scale * (-36 * Math.cos(angle) + 41 * Math.sin(angle));
    const axleY = start.y + start.scale * (-36 * Math.sin(angle) - 41 * Math.cos(angle));
    place({
      x: mix(opening.x, axleX, pullback), y: mix(opening.y, axleY, pullback),
      angle: mix(0, start.angle, pullback), scale: mix(opening.zoom, start.scale, pullback),
      rotation: rotation + 48 * Math.sin(Math.PI * pullback), atAxle: true,
    });
    for (const part of [frame, front]) part.setAttribute('opacity', mix(0.11, 1, pullback));
    shadow.setAttribute('opacity', 0.19 * pullback);
    pin.setAttribute('opacity', 1 - ease(after(t, .22, .30)));
    wash.setAttribute('opacity', mix(.79, 0, pullback));
    sign.setAttribute('opacity', '0');
    signature.setAttribute('opacity', t >= 0.23 ? 1 - ease(after(t, .88, 1)) : 0);
    const lead = after(t, .23, .35);
    const letters = after(t, .35, .63);
    const exit = after(t, .77, .96);
    parts[2].path.setAttribute('stroke-width', String(mix(2.3, 8, ease(after(t, .84, .97)))));
    trace(0, lead, t < .35);
    trace(1, letters, t >= .35 && t < .77);
    trace(2, exit, t >= .77);
    tip.setAttribute('opacity', t < .63 || (t >= .77 && t < .96) ? '1' : '0');
  }

  return {
    arrived,
    move(from, to, t) {
      if (from === 0) intro(t);
      else arrived(to, mix(stops[from], stops[to], 1 - Math.pow(1 - t, 2.65)));
    },
  };
}
