import { clamp } from './story.js';

const sine = Math.sin;
const mix = (a, b, p) => a + (b - a) * p;
const rgb = (a, b, p) => `rgb(${a.map((c, i) => Math.round(mix(c, b[i], p))).join(',')})`;
const rgba = (color, alpha) => `rgba(${color},${clamp(alpha)})`;

function samples(count, seed) {
  let value = seed;
  const random = () => ((value = (Math.imul(value, 1664525) + 1013904223) >>> 0) / 4294967296);
  return Array.from({ length: count }, () => [random(), random(), random(), random(), random()]);
}

const stars = samples(240, 133);
const ripples = samples(650, 491).sort((a, b) => a[1] - b[1]);
const facets = samples(70, 328);

export function composition(w, h, card = false) {
  const narrow = w / h < 0.92;
  const shortPortrait = !card && narrow && h < 550;
  const baseline = h * (card ? 0.596 : shortPortrait ? 0.716 : narrow ? 0.645 : 0.633);
  const scale = Math.min(w * (card ? 0.0052 : narrow ? 0.008 : 0.0042), h * 0.00435) * (card ? 1 : 1.16);
  const x = w * (card ? 0.64 : narrow ? 0.64 : 0.719);
  return { x, baseline, scale, lampY: baseline - 39 * scale, horizon: h * (card ? 0.571 : shortPortrait ? 0.693 : narrow ? 0.622 : 0.609) };
}

function glow(ctx, x, y, radius, color, opacity, stretch = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, stretch);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  g.addColorStop(0, rgba(color, opacity));
  g.addColorStop(0.28, rgba(color, opacity * 0.56));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-radius, -radius, 2 * radius, 2 * radius);
  ctx.restore();
}

function polygon(ctx, fill, vertices) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(...vertices[0]);
  for (const point of vertices.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fill();
}

function sky(ctx, w, h, horizon, x, light, time) {
  const g = ctx.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, rgb([8, 20, 35], [37, 62, 87], light));
  g.addColorStop(0.57, rgb([19, 43, 62], [64, 103, 124], light));
  g.addColorStop(1, rgb([41, 71, 85], [132, 162, 176], light));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  glow(ctx, w * 0.25, h * 0.14, w * 0.53, '56,97,119', 0.18, 0.54);
  ctx.fillStyle = '#e1e8da';
  for (const [a, b, c, d, e] of stars) {
    const alpha = Math.pow(c, 3) * (1 - b * 0.73) * (1 - light * 0.44);
    ctx.globalAlpha = alpha * (0.77 + 0.19 * sine(time * 0.45 + e * 20));
    const size = c > 0.974 ? 2.2 : 0.6 + d * 0.62;
    ctx.fillRect(a * w, b * horizon * 0.94, size, size);
  }
  ctx.globalAlpha = 1;
  // Low bands of sea mist wash over the distant horizon.
  glow(ctx, w * 0.36, horizon * 0.91, Math.max(w * 0.7, h * 0.5), '100,145,147', 0.26 + light * 0.12, 0.05);
  glow(ctx, x, horizon, Math.max(w * 0.48, h * 0.35), '235,176,99', 0.085 + light * 0.38, 0.18);
  for (let i = 0; i < 18; i++) {
    const [a, b, c, d] = facets[i];
    glow(ctx, (a + sine(time * 0.1 + b) * 0.014) * w, horizon * (0.74 + b * 0.25),
      w * (0.11 + c * 0.29), i % 2 ? '65,119,129' : '5,29,44', 0.13 + d * 0.16, 0.04 + d * 0.1);
  }
}

function sea(ctx, w, h, horizon, x, light, time) {
  const depth = h - horizon;
  const g = ctx.createLinearGradient(0, horizon, 0, h);
  g.addColorStop(0, rgb([34, 72, 85], [92, 143, 153], light));
  g.addColorStop(0.36, rgb([17, 44, 63], [49, 107, 132], light));
  g.addColorStop(1, rgb([10, 29, 46], [31, 75, 102], light));
  ctx.fillStyle = g;
  ctx.fillRect(0, horizon, w, depth);
  const wake = Math.max(w * 0.16, h * 0.12);
  glow(ctx, x, horizon + depth * 0.045, wake * 1.6, '247,196,113', 0.11 + light * 0.42, 0.28);
  glow(ctx, x, horizon + depth * 0.31, wake, '187,152,94', light * 0.21, 0.88);
  for (let i = 0; i < 9; i++) {
    const p = (i + 0.3) / 9;
    const y = horizon + p * p * depth;
    ctx.strokeStyle = rgba('81,141,149', 0.07 + light * 0.08);
    ctx.lineWidth = 1 + p * 0.9;
    ctx.beginPath();
    ctx.moveTo(-40, y);
    ctx.bezierCurveTo(w * 0.24, y + p * 26, w * 0.57, y - p * 32, w + 40, y + p * 16);
    ctx.stroke();
  }
  const count = w < 640 ? 420 : ripples.length;
  for (let i = 0; i < count; i++) {
    const [a, b, c, d, e] = ripples[Math.floor(i * ripples.length / count)];
    const depthAt = Math.pow(b, 1.75);
    const px = (a * 1.2 - 0.1) * w + sine(time * 0.85 + e * 16) * (1 + b * 12);
    const y = horizon + depthAt * depth + sine(time * 0.78 - a * 18 + b * 30) * b * 3;
    const length = Math.max(2, (0.002 + b * b * 0.075) * w * (0.25 + c));
    const streetWidth = wake * (0.11 + depthAt * 0.85);
    const reflected = Math.exp(-Math.pow((px - x - sine(b * 27 + time) * streetWidth * 0.33) / streetWidth, 2));
    const gold = reflected * (1 - depthAt * 0.55) * (0.12 + light * 0.71);
    const gleam = (0.04 + c * 0.26) * (1 - depthAt * 0.67) * (0.74 + 0.24 * sine(time * 1.1 + d * 20));
    ctx.strokeStyle = gold > 0.11 && d > 0.24 ? rgba('255,213,145', gold * (0.19 + e * 0.7))
      : rgba(e > 0.54 ? '126,184,184' : '1,14,24', gleam * (1 + light * 0.23));
    ctx.lineWidth = 0.55 + c * (0.45 + depthAt * 1.6);
    ctx.beginPath();
    ctx.moveTo(px - length, y + depthAt * 2);
    ctx.quadraticCurveTo(px - length * 0.2, y - b * (1.6 + e * 5), px + length, y + depthAt * (d - 0.42) * 13);
    ctx.stroke();
  }
}

function beam(ctx, w, wX, y, light, time) {
  if (light < 0.015) return;
  const angle = sine(time * 0.3) * 0.047 - 0.073;
  const reach = w * 0.92;
  ctx.save();
  ctx.translate(wX, y);
  ctx.rotate(angle);
  for (const [width, alpha] of [[0.15, 0.097], [0.09, 0.13], [0.035, 0.15]]) {
    const gradient = ctx.createLinearGradient(0, 0, reach, 0);
    gradient.addColorStop(0, rgba('255,219,157', alpha * light * 1.45));
    gradient.addColorStop(0.25, rgba('255,213,147', alpha * light));
    gradient.addColorStop(1, rgba('255,200,130', 0));
    polygon(ctx, gradient, [[-1, -2], [reach, -reach * width], [reach, reach * width * 0.68], [-1, 2]]);
  }
  ctx.scale(-1, 1);
  ctx.rotate(0.1 + sine(time * 0.3) * 0.025);
  const scatter = ctx.createLinearGradient(0, 0, reach * 0.86, 0);
  scatter.addColorStop(0, rgba('255,221,154', 0.18 * light));
  scatter.addColorStop(0.41, rgba('255,212,138', 0.11 * light));
  scatter.addColorStop(1, 'rgba(255,211,148,0)');
  polygon(ctx, scatter, [[0, -1], [reach * 0.86, -reach * 0.12], [reach * 0.86, reach * 0.03], [0, 2]]);
  ctx.restore();
}

function lighthouse(ctx, { x, scale, baseline }, light, reveal) {
  ctx.save();
  ctx.translate(x, baseline);
  ctx.scale(scale, scale);
  const stone = ctx.createLinearGradient(0, -8, 0, 9);
  stone.addColorStop(0, rgb([26, 48, 59], [86, 109, 114], light));
  stone.addColorStop(1, rgb([8, 21, 33], [45, 66, 78], light));
  polygon(ctx, stone, [[-58, 7], [-49, 3.5], [-37, 2.1], [-28, -2], [-21, -3.6], [-14, -7], [-3, -6.5], [7, -9], [15, -5], [23, -4.5], [32, -1], [49, 1], [57, 5], [48, 7.5], [12, 9], [-23, 8]]);
  for (let i = 0; i < 43; i++) {
    const [a, b, c, d] = facets[i];
    const px = (a - 0.5) * 99;
    const y = (1 - Math.abs(px) / 52) * -8 * b + 3.8;
    polygon(ctx, rgba(c > 0.55 ? '144,154,145' : '2,13,22', 0.15 + c * light * 0.18),
      [[px, y], [px + c * 4.2, y - d * 1.4], [px + 2 * d, y + 0.45]]);
  }
  ctx.globalAlpha = reveal;
  const wall = ctx.createLinearGradient(-6, 0, 6, 0);
  wall.addColorStop(0, '#152630');
  wall.addColorStop(0.56, rgb([63, 79, 79], [151, 149, 119], light));
  wall.addColorStop(1, rgb([106, 107, 94], [211, 187, 139], light));
  polygon(ctx, wall, [[-6.7, -6], [-4.5, -34], [4.5, -34], [6.6, -6]]);
  polygon(ctx, rgba('2,18,27', 0.32), [[-5.8, -15], [5.9, -16], [6.2, -12], [-6.1, -11]]);
  ctx.fillStyle = '#09161d';
  for (const y of [-29, -21]) ctx.fillRect(-0.7, y, 1.4, 3.8);
  ctx.fillRect(-1.4, -10, 2.8, 4);
  polygon(ctx, '#0d1c24', [[-8.3, -34], [8.3, -34], [6.7, -36], [-6.7, -36]]);
  ctx.fillStyle = rgb([136, 114, 83], [255, 228, 158], light);
  ctx.fillRect(-4.8, -43, 9.6, 7.2);
  ctx.fillStyle = '#222b2c';
  for (const rail of [-5, -2.4, 2.8, 4.7]) ctx.fillRect(rail, -43.8, 0.7, 8);
  polygon(ctx, rgb([17, 31, 39], [49, 47, 41], light), [[-7, -43], [-2.2, -47.3], [0, -47.8], [2.2, -47.3], [7, -43]]);
  ctx.fillRect(-0.24, -50, 0.5, 2.5);
  ctx.fillStyle = rgba('255,238,192', 0.55 + light * 0.45);
  ctx.fillRect(-1.8, -40, 3.6, 1.8);
  glow(ctx, 0, -39, 10 + light * 15, '255,185,90', 0.35 + light * 0.36, 0.83);
  glow(ctx, 0, -39, 3 + light * 3, '255,235,175', 0.56 + light * 0.35, 0.76);
  ctx.restore();
}

export function paintScene(ctx, w, h, { light = 0, time = 0, card = false, reveal = 1 } = {}) {
  const layout = composition(w, h, card);
  sky(ctx, w, h, layout.horizon, layout.x, light, time);
  sea(ctx, w, h, layout.horizon, layout.x, light, time);
  if (reveal > 0) {
    ctx.save();
    ctx.globalAlpha = reveal * reveal;
    beam(ctx, w, layout.x, layout.lampY, light, time);
    glow(ctx, layout.x, layout.lampY, layout.scale * (20 + light * 18), '248,180,100', 0.17 + light * 0.23, 0.76);
    ctx.restore();
  }
  lighthouse(ctx, layout, light, reveal);
  return layout;
}
