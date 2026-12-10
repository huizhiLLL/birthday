import { clamp } from './story.js';

export const tideSize = { width: 580, height: 245 };
const { width, height } = tideSize;
const { sin, cos, exp, PI } = Math;
const swells = [
  [0, 271], [0.23, 267], [0.82, 196], [1.07, 207],
  [1.68, 112], [1.92, 126], [2.56, 46], [2.77, 55], [3.21, 8],
];

export function tideLevel(seconds) {
  for (let i = 1; i < swells.length; i++) {
    const [end, level] = swells[i];
    if (seconds > end) continue;
    const [start, previous] = swells[i - 1];
    const p = clamp((seconds - start) / (end - start));
    return previous + (level - previous) * (p * p * (3 - 2 * p));
  }
  return swells.at(-1)[1];
}

function detailSeeds(count, seed) {
  const next = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  return Array.from({ length: count }, () => [next(), next(), next(), next(), next()]);
}

const ripples = detailSeeds(430, 931);
const foam = detailSeeds(340, 142);
const spray = detailSeeds(95, 260);
const motionEnvelope = time => clamp(time / 0.38) * (1 - clamp((time - 2.73) / 0.51));

function crestAt(x, level, time, lift, back = false) {
  const phase = x * (back ? 0.027 : 0.034) + time * (back ? 3.6 : -5.7);
  const bend = phase + 0.43 * sin(phase);
  const primary = sin(bend) * (back ? 8 : 12) - 6 * Math.pow(0.5 + 0.5 * sin(bend + 0.82), 6);
  const crossSea = 6 * sin(x * 0.014 + time * 3.5) + 2.7 * sin(x * 0.111 - time * 8);
  return level + lift * (primary + crossSea);
}

function trace(ctx, surface, offset = 0) {
  ctx.moveTo(-8, surface(-8) + offset);
  for (let x = -6; x <= width + 8; x += 2) ctx.lineTo(x, surface(x) + offset);
}

function waterShape(ctx, surface) {
  ctx.beginPath();
  trace(ctx, surface);
  ctx.lineTo(width + 8, height + 72);
  ctx.lineTo(-8, height + 72);
  ctx.closePath();
}

function paintFace(ctx, surface, level, time) {
  const depth = ctx.createLinearGradient(0, level - 18, 0, level + 166);
  depth.addColorStop(0, '#8cbcbc');
  depth.addColorStop(0.12, '#4b929c');
  depth.addColorStop(0.31, '#235e74');
  depth.addColorStop(0.68, '#163d55');
  depth.addColorStop(1, '#102d43');
  ctx.fillStyle = depth;
  ctx.fill();
  ctx.save();
  ctx.clip();

  // The dark face below each lip gives the swell a sense of thickness.
  const curl = ctx.createLinearGradient(0, level - 22, 0, level + 67);
  curl.addColorStop(0, '#071c2d05');
  curl.addColorStop(0.47, '#071c2d9e');
  curl.addColorStop(1, '#071c2d00');
  ctx.beginPath();
  trace(ctx, surface, 5);
  for (let x = width + 8; x >= -8; x -= 2) {
    ctx.lineTo(x, surface(x) + 9 + 21 * Math.pow(0.5 + 0.5 * sin(x * 0.033 - time * 5.7), 1.6));
  }
  ctx.closePath();
  ctx.fillStyle = curl;
  ctx.fill();

  // Intersecting arcs trace the light between small ripples under the surface.
  for (const [a, b, c, d, e] of ripples) {
    const x = a * (width + 45) - 27 + sin(time * 2.9 + b * 30) * (3 + 12 * c);
    const distance = 5 + b * 238;
    const sweep = 3 + c * (8 + distance * 0.11);
    const y = surface(x) + distance + sin(x * 0.052 + time * 5 + b * 37) * (3 + c * 4);
    if (y < 0 || y > height + 6) continue;
    const glint = 0.53 + 0.47 * sin(time * 4 + d * 33);
    const alpha = (0.1 + glint * 0.32) * (1 - b * 0.67);
    ctx.strokeStyle = `rgba(${e > 0.29 ? '172,231,220' : '3,21,39'},${alpha})`;
    ctx.lineWidth = 0.35 + e * 1.12;
    ctx.beginPath();
    ctx.moveTo(x - sweep, y + 2 * d);
    ctx.bezierCurveTo(x - sweep * 0.4, y - c * 5, x + sweep * 0.54, y + d * 5, x + sweep, y + 2 - d * 4);
    ctx.stroke();
  }
  ctx.restore();
}

function paintFoam(ctx, surface, time, lift) {
  for (let x = -24; x < width; x += 17) {
    const patch = 0.5 + 0.5 * sin(x * 0.079 - time * 8 + 1.8 * sin(x * 0.023));
    if (patch < 0.5) continue;
    const span = 7 + patch * 19;
    const depth = patch * lift;
    ctx.beginPath();
    ctx.moveTo(x, surface(x) + 1.5);
    for (let step = 2; step <= span; step += 2) {
      ctx.lineTo(x + step, surface(x + step) - depth * (1 + 1.8 * sin(step * 1.6 + time * 10)));
    }
    for (let step = Math.floor(span / 2) * 2; step >= 0; step -= 2) {
      const taper = sin(PI * step / span);
      ctx.lineTo(x + step, surface(x + step) + depth * taper * (4 + 4 * sin(step * 1.13 + x)));
    }
    ctx.closePath();
    ctx.fillStyle = `rgba(214,244,233,${depth * 0.72})`;
    ctx.fill();
  }

  for (const [a, b, c, d, e] of foam) {
    const x = ((a * width + (16 + b * 20) * time) % (width + 28)) - 14;
    const patch = 0.5 + 0.5 * sin(x * 0.067 - time * 7 + 1.5 * sin(x * 0.021));
    const taper = patch * patch;
    const y = surface(x) - 2 + b * b * (5 + taper * 19);
    const length = 0.8 + d * (1 + taper * 6);
    const opacity = (0.15 + e * 0.69) * (0.37 + taper * 0.63) * lift;
    ctx.beginPath();
    if (c < 0.48) {
      ctx.ellipse(x, y, length, 0.45 + b * 1.34, 0.23 * sin(x + d), 0, 2 * PI);
      ctx.fillStyle = `rgba(226,249,237,${opacity})`;
      ctx.fill();
    } else {
      ctx.moveTo(x - length, y + 2);
      ctx.quadraticCurveTo(x, y - 2 - b * 4, x + length * 1.2, y + 1);
      ctx.strokeStyle = `rgba(226,249,237,${opacity})`;
      ctx.lineWidth = 0.45 + e * 0.8;
      ctx.stroke();
    }
  }

  // Droplets arc up from the lip and lose opacity as they fall back.
  for (const [a, b, c, d, e] of spray) {
    const age = (time * (1.5 + c * 0.8) + b) % 1;
    const origin = a * width + 9 * sin(time * 3 + d * 19);
    const x = origin + age * (14 + d * 45);
    const arc = 4 * age * (1 - age);
    const y = surface(origin) - arc * lift * (5 + d * 25) + age * 3;
    const alpha = sin(PI * age) * (0.22 + e * 0.41) * lift;
    ctx.fillStyle = `rgba(230,250,239,${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 0.42 + e * 1.08, 0.5 + d * 0.86, 0, 0, 2 * PI);
    ctx.fill();
  }
}

export function paintTide(ctx, initials, time) {
  const level = tideLevel(time);
  const lift = motionEnvelope(time);
  const front = x => crestAt(x, level, time, lift);
  const rear = x => crestAt(x, level - 9 * lift, time, lift, true);
  ctx.clearRect(0, 0, width, height);
  waterShape(ctx, rear);
  ctx.fillStyle = '#3d7889';
  ctx.fill();
  ctx.strokeStyle = '#80bbb984';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  trace(ctx, rear);
  ctx.stroke();
  waterShape(ctx, front);
  paintFace(ctx, front, level, time);
  paintFoam(ctx, front, time, lift);

  // Clip the water and the spray together, leaving the letters transparent above the tide.
  ctx.font = '400 219px Gloock, "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '-14px';
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = '#fff';
  ctx.fillText(initials, width / 2, 196, width - 20);
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = '#b6d0cb89';
  ctx.lineWidth = 1;
  ctx.strokeText(initials, width / 2, 196, width - 20);
}
