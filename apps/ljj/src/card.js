import { sceneWidth, sceneHeight, cardArt } from './illustration.js';
import QRCode from 'qrcode';
import { hasAge, publicUrl } from './config.js';
import jiajinQr from './assets/jiajin-qr.png';

export const cardSize = { width: 1440, height: 1920 };
const cream = '#f7efdb';
const ink = '#34493e';
const rust = '#864b37';
const serif = '"Cormorant Garamond", Georgia, serif';
const chinese = '"Tsanger JinKai 04", "Songti SC", "Noto Serif CJK SC", SimSun, serif';

function fitLine(ctx, text, x, y, size, family, color, maxWidth, style = '') {
  ctx.font = `${style} ${size}px ${family}`.trim();
  const measure = ctx.measureText(text).width;
  if (measure > maxWidth) ctx.font = `${style} ${Math.floor(size * maxWidth / measure)}px ${family}`.trim();
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function rule(ctx, x1, y, x2) {
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
}

export function qrGeometry(count, side = 180) {
  const quiet = 4;
  const module = Math.floor(side / (count + quiet * 2));
  if (module < 3) throw new Error('二维码链接过长，请在配置中填写更短的公开地址。');
  const width = module * (count + quiet * 2);
  return { quiet, module, width, inset: Math.floor((side - width) / 2) };
}

function stamp(ctx, url, x, y) {
  const { modules } = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const { quiet, module, width, inset } = qrGeometry(modules.size);
  ctx.fillStyle = '#fff';
  ctx.fillRect(x + inset, y + inset, width, width);
  ctx.fillStyle = '#26382f';
  for (let row = 0; row < modules.size; row++) {
    for (let col = 0; col < modules.size; col++) {
      if (modules.get(row, col)) {
        ctx.fillRect(x + inset + (col + quiet) * module, y + inset + (row + quiet) * module, module, module);
      }
    }
  }
}

function loadImage(source) {
  const image = new Image();
  return new Promise((resolve, reject) => {
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('贺卡素材未能载入，请重试。'));
    image.src = source;
  });
}

function drawCard(ctx, art, gift, bike, url, qrImage) {
  const { width, height } = cardSize;
  ctx.fillStyle = cream;
  ctx.fillRect(0, 0, width, height);
  const innerBorder = 58;
  ctx.save();
  ctx.beginPath();
  ctx.rect(innerBorder, innerBorder, width - 2 * innerBorder, height - 2 * innerBorder);
  ctx.clip();
  ctx.drawImage(art, 0, 568, width, 704);
  if (bike) {
    const ratio = bike.width / sceneWidth;
    ctx.drawImage(bike, 0, 220 * ratio, bike.width, (sceneHeight - 220) * ratio, 0, 568, width, 704);
  }
  ctx.restore();

  ctx.strokeStyle = '#bca779';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, width - 96, height - 96);
  ctx.lineWidth = 1;
  ctx.strokeRect(innerBorder, innerBorder, width - 2 * innerBorder, height - 2 * innerBorder);
  ctx.textAlign = 'center';
  const center = width / 2;
  fitLine(ctx, `F O R   ${gift.name.toUpperCase()}`, center, 163, 41, serif, rust, 1120, '600');
  rule(ctx, center - 43, 200, center + 43);
  fitLine(ctx, 'Happy Birthday', center, 403, 191, serif, ink, 1200, 'italic');
  const edition = hasAge(gift.age) ? `${gift.initials}   /   ${gift.age}   /   ${gift.year}` : `${gift.initials}   /   ${gift.year}`;
  fitLine(ctx, edition, center, 500, 46, serif, rust, 1140, '600');
  fitLine(ctx, gift.verse.replace(/\s+/g, ' '), center, 1395, 60, serif, ink, 1170, 'italic');
  fitLine(ctx, gift.reference, center, 1463, 38, serif, rust, 1170, '600');
  rule(ctx, center - 36, 1523, center + 36);
  fitLine(ctx, gift.cardWish, center, 1603, 42, chinese, ink, 1170);
  ctx.textAlign = 'left';
  fitLine(ctx, gift.sender, 118, 1796, 43, chinese, ink, 890);
  if (url) {
    if (qrImage) ctx.drawImage(qrImage, 1108, 1590, 240, 240);
    else stamp(ctx, url, 1138, 1634);
    ctx.textAlign = 'center';
    fitLine(ctx, '重温这份礼物', 1228, 1844, 23, chinese, ink, 210);
  }
}

export async function makeCard(gift, bike) {
  const settledFonts = document.fonts?.load
    ? Promise.allSettled([
      document.fonts.load('600 40px "Cormorant Garamond"'),
      document.fonts.load('italic 60px "Cormorant Garamond"'),
      document.fonts.load('400 42px "Tsanger JinKai 04"', `${gift.cardWish}${gift.sender}重温这份礼物`),
    ])
    : Promise.resolve();
  const url = publicUrl(gift.url);
  const artSource = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(cardArt(Boolean(bike), gift.age))}`;
  const [art, qrImage] = await Promise.all([
    loadImage(artSource),
    url === 'https://jiajin.huizhi.ink/' ? loadImage(jiajinQr) : null,
    settledFonts,
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = cardSize.width;
  canvas.height = cardSize.height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('当前浏览器无法绘制贺卡。');
  drawCard(ctx, art, gift, bike, url, qrImage);
  if (canvas.toBlob) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('未能生成 PNG，请重试。')), 'image/png');
    });
  }
  const raw = atob(canvas.toDataURL('image/png').split(',')[1]);
  return new Blob([Uint8Array.from(raw, char => char.charCodeAt(0))], { type: 'image/png' });
}

export function imageData(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('未能打开贺卡原图。'));
    reader.readAsDataURL(blob);
  });
}
