import QRCode from 'qrcode';
import { hasAge, publicUrl } from './config.js';
import { paintScene } from './scene.js';

const width = 1440;
const height = 2160;
const cream = '#f1e6cf';
const gold = '#d9bb86';
const serif = '"Cormorant Garamond", Georgia, serif';
const display = `Gloock, ${serif}`;
const script = `Explora, ${serif}`;
const chinese = '"Noto Serif SC", "Songti SC", "Noto Serif CJK SC", SimSun, serif';

function label(ctx, text, x, y, size, color = cream, family = serif) {
  ctx.font = `${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function line(ctx, x, y, endX, endY, color) {
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(endX, endY);
  ctx.stroke();
}

function wrap(ctx, text, maxWidth) {
  const lines = [];
  let row = '';
  const words = text.trim().split(/\s+/);
  for (const word of words) {
    const proposed = row ? `${row} ${word}` : word;
    if (row && ctx.measureText(proposed).width > maxWidth) {
      lines.push(row);
      row = word;
    } else row = proposed;
  }
  if (row) lines.push(row);
  if (lines.length !== 2) return lines;

  let smallestDifference = Infinity;
  for (let i = 1; i < words.length; i++) {
    const first = words.slice(0, i).join(' ');
    const second = words.slice(i).join(' ');
    const firstWidth = ctx.measureText(first).width;
    const secondWidth = ctx.measureText(second).width;
    const difference = Math.abs(firstWidth - secondWidth);
    if (Math.max(firstWidth, secondWidth) <= maxWidth && difference < smallestDifference) {
      lines[0] = first;
      lines[1] = second;
      smallestDifference = difference;
    }
  }
  return lines;
}

function drawQr(ctx, url, x, y) {
  const { modules } = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const quiet = 4;
  const step = Math.floor(182 / (modules.size + quiet * 2));
  // Keep every module on the pixel grid, including the four-module quiet zone.
  if (step < 3) throw new Error('正式网址太长，请使用更短的链接。');
  const side = step * (modules.size + quiet * 2);
  const left = x + Math.floor((182 - side) / 2);
  const top = y + Math.floor((182 - side) / 2);
  ctx.fillStyle = '#fff';
  ctx.fillRect(left, top, side, side);
  ctx.fillStyle = '#121b21';
  for (let row = 0; row < modules.size; row++) {
    for (let col = 0; col < modules.size; col++) {
      if (modules.get(row, col)) ctx.fillRect(left + (col + quiet) * step, top + (row + quiet) * step, step, step);
    }
  }
}

export function drawCard(ctx, gift, postcard) {
  if (postcard) ctx.drawImage(postcard, 0, 0, width, height);
  else paintScene(ctx, width, height, { light: 0.89, time: 4.1, card: true });
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ad987366';
  ctx.strokeRect(56, 56, width - 112, height - 112);
  ctx.lineWidth = 1;
  ctx.strokeRect(67, 67, width - 134, height - 134);
  for (const x of [67, width - 67]) for (const y of [67, height - 67]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = gold;
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  }
  ctx.textAlign = 'center';
  const center = width / 2;
  label(ctx, `F O R   ${[...gift.romanName.toUpperCase()].join(' ')}`, center, 230, 35, gold);
  line(ctx, center - 54, 285, center + 54, 285, '#d0a96582');
  label(ctx, 'Happy', center, 456, 242, gold, script);
  label(ctx, 'Birthday', center, 678, 156, cream, display);
  const showAge = hasAge(gift.age);
  if (showAge) label(ctx, String(gift.age), center, 844, 148, gold, display);
  label(ctx, `${gift.initials}   ·   ${gift.year}`, center, showAge ? 889 : 765, 38, '#e5d7bc');
  const verse = `${gift.verseLead} ${gift.strength}.`;
  ctx.font = `55px ${serif}`;
  const rows = wrap(ctx, verse, 1000);
  ctx.save();
  ctx.shadowColor = '#020a14';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 2;
  const verseBottom = 1807;
  rows.forEach((text, i) => label(ctx, text, center, verseBottom - (rows.length - 1 - i) * 65, 55));
  label(ctx, gift.reference, center, 1869, 35, gold);
  ctx.restore();
  const url = publicUrl(gift.url);
  if (url) {
    drawQr(ctx, url, width - 320, height - 277);
    label(ctx, '重温礼物', width - 229, height - 74, 26, cream, chinese);
  }
  ctx.textAlign = 'left';
  line(ctx, 132, height - 245, 207, height - 245, '#d0a96582');
  label(ctx, gift.sender, 132, height - 155, 42, cream, chinese);
}

function canvasBlob(canvas) {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('无法生成 PNG。')), 'image/png');
    } else {
      try {
        const bytes = atob(canvas.toDataURL('image/png').split(',')[1]);
        resolve(new Blob([Uint8Array.from(bytes, char => char.charCodeAt(0))], { type: 'image/png' }));
      } catch (error) {
        reject(error);
      }
    }
  });
}

function loadPostcard(url) {
  if (!url) return Promise.resolve(null);
  return new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

export async function makeCard(gift, postcardUrl) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('当前设备无法绘制贺卡。');
  drawCard(ctx, gift, await loadPostcard(postcardUrl));
  return canvasBlob(canvas);
}
