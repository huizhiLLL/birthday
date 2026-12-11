import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-400-italic.css';
import './style.css';
import { gift as giftConfig, hasAge, stations } from './config.js';
import { mountScene } from './scene.js';
import { playOpening } from './opening.js';
import { revealChapterLines } from './chapter-reveal.js';

const debugAge = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('age')) : 0;
const gift = hasAge(debugAge) ? { ...giftConfig, age: debugAge } : giftConfig;
const app = document.querySelector('#gift');
app.innerHTML = `<div class="postcard">
  <header class="masthead">
    <span class="recipient" id="recipient"></span>
    <span class="edition" id="edition"></span>
  </header>
  <article class="chapter" aria-live="polite" aria-atomic="true"></article>
  <div class="landscape">
    <svg viewBox="0 0 900 660" preserveAspectRatio="xMinYMax slice" aria-hidden="true"></svg>
    <canvas class="bicycle-layer" aria-hidden="true" hidden></canvas>
  </div>
  <footer class="route-bar">
    <ol class="route-index" aria-label="旅程进度"></ol>
    <div class="route-actions">
      <button class="replay" type="button" hidden>重温</button>
      <button class="advance" type="button">
        <span></span>
        <svg class="advance-icon" aria-hidden="true" viewBox="0 0 24 16" width="24" height="16">
          <path class="advance-arrow" d="M1 8h20m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
          <g class="advance-dots" fill="currentColor"><circle cx="5" cy="8" r="1.25"/><circle cx="12" cy="8" r="1.25"/><circle cx="19" cy="8" r="1.25"/></g>
        </svg>
      </button>
    </div>
  </footer>
</div>
<dialog class="keepsake" aria-labelledby="keepsake-title">
  <div class="keepsake-inner">
    <header class="keepsake-header">
      <h2 id="keepsake-title">旅途纪念卡</h2>
      <form method="dialog">
        <button class="close-card" aria-label="关闭纪念卡" autofocus><span aria-hidden="true">×</span></button>
      </form>
    </header>
    <div class="card-print">
      <img class="card-image" width="1440" height="1920" alt="生日纪念卡原图" hidden>
      <p class="card-status" role="status"></p>
      <button type="button" class="card-retry" hidden>再试一次</button>
    </div>
    <div class="save-tools" hidden>
      <span>长按即可保存</span>
      <a class="download">下载</a>
    </div>
  </div>
</dialog>`;

const select = selector => app.querySelector(selector);
const postcard = select('.postcard');
const chapter = select('.chapter');
const landscape = select('.landscape');
const advance = select('.advance');
const replay = select('.replay');
const keepsake = select('.keepsake');
const progress = select('.route-index');
const cardImage = select('.card-image');
const cardStatus = select('.card-status');
const cardRetry = select('.card-retry');
const saveTools = select('.save-tools');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const art = mountScene(landscape.querySelector('svg'), landscape.querySelector('canvas'), gift);
let stage = 0;
let movement = null;
let chapterReveal = null;
let speed = 1;
let lastAdvance = -Infinity;
let autoTimer;
let allowAutoplay = true;
let openingActive = !(import.meta.env.DEV && new URLSearchParams(location.search).has('stage'));
let keepsakeViewed = false;
let cardPending = null;
let cardUrl = '';

const steps = [
  { label: '生日来信', title: '沿着小路，向前', subtitle: '轻推一下，沿着路出发', action: '轻推前行' },
  { label: '感谢', title: '有些小事，我还记得', body: gift.thanks, action: '轻推前行' },
  { label: '爱的源头', title: gift.verse, body: [gift.verseLead], action: '轻推前行', verse: true },
  { label: '新的路标', title: '新的一岁', body: [gift.milestone], action: '轻推前行', milestone: true },
  { label: '祝福', title: '愿你一路平安', body: gift.blessing, action: '打开纪念卡' },
  { label: '祝福', title: '愿你一路平安', body: gift.blessing, action: '查看纪念卡' },
];

document.title = `For ${gift.name} · Birthday ${gift.year}`;
select('#recipient').textContent = `For ${gift.name}`;
select('#edition').textContent = `Birthday ${gift.year}`;
cardImage.alt = `写给 ${gift.name} 的生日纪念卡，印有沿乡间小路前行的自行车，以及经文 ${gift.reference}`;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text.replace(/\{name\}/g, () => gift.name);
  return node;
}

const markers = stations.map(name => {
  const marker = element('li', '', name);
  progress.append(marker);
  return marker;
});

function renderChapter(animate = false) {
  const step = steps[stage];
  chapter.replaceChildren();
  chapter.dataset.kind = step.verse ? 'verse' : step.milestone ? 'milestone' : stage === 0 ? 'opening' : 'note';
  chapter.classList.remove('departing');
  chapter.append(element('p', 'eyebrow', step.label));
  if (step.verse) {
    const quote = element('blockquote', 'verse');
    quote.lang = 'en';
    quote.append(element('p', '', step.title), element('cite', '', gift.reference));
    chapter.append(quote);
  } else {
    const title = element(stage === 0 ? 'h1' : 'h2', 'chapter-title', step.title);
    if (step.milestone && hasAge(gift.age)) title.prepend(element('span', 'age', String(gift.age)));
    chapter.append(title);
  }
  if (step.subtitle) chapter.append(element('p', 'subtitle', step.subtitle));
  for (const paragraph of step.body ?? []) chapter.append(element('p', 'note', paragraph));
  if (step.body === gift.blessing) chapter.append(element('p', 'birthday-wish', gift.birthdayWish));
  for (const [i, marker] of markers.entries()) {
    if (i === stage) marker.setAttribute('aria-current', 'step');
    else marker.removeAttribute('aria-current');
    marker.classList.toggle('passed', i < stage);
  }
  advance.firstElementChild.textContent = step.action;
  advance.removeAttribute('aria-disabled');
  replay.hidden = stage !== 4 || !keepsakeViewed;
  if (animate) startChapterReveal();
}

function startChapterReveal() {
  const reveal = chapter.animate ? revealChapterLines(chapter, speed) : null;
  if (!reveal) return;
  chapterReveal = reveal;
  advance.setAttribute('aria-disabled', 'true');
  const unlock = () => {
    if (chapterReveal !== reveal) return;
    chapterReveal = null;
    if (!movement) advance.removeAttribute('aria-disabled');
    scheduleAutoAdvance();
  };
  reveal.finished.then(unlock, unlock);
}

function prepareCard() {
  if (cardUrl) return Promise.resolve();
  if (!cardPending) {
    cardPending = drawKeepsake().finally(() => { cardPending = null; });
  }
  return cardPending;
}

async function drawKeepsake() {
  cardRetry.hidden = true;
  cardStatus.hidden = false;
  cardStatus.textContent = '正在绘制纪念卡…';
  try {
    const [{ makeCard, imageData }, bicycle] = await Promise.all([import('./card.js'), art.cardBicycle()]);
    const blob = await makeCard(gift, bicycle);
    const source = await imageData(blob);
    await new Promise((resolve, reject) => {
      cardImage.onload = resolve;
      cardImage.onerror = () => reject(new Error('原图打开失败。'));
      cardImage.src = source;
    });
    if (cardImage.decode) await cardImage.decode();
    cardImage.hidden = false;
    const link = select('.download');
    cardUrl = URL.createObjectURL(blob);
    link.href = cardUrl;
    link.download = `${gift.initials}-${gift.year}-birthday.png`;
    saveTools.hidden = false;
    cardStatus.hidden = true;
  } catch {
    cardStatus.textContent = '暂时没能打开纪念卡';
    cardRetry.hidden = false;
  }
}

async function openKeepsake() {
  await prepareCard();
  if (stage === 5 && !keepsake.open) keepsake.showModal();
}

function clearAutoAdvance() {
  clearTimeout(autoTimer);
}

function scheduleAutoAdvance() {
  clearAutoAdvance();
  if (!allowAutoplay || openingActive || document.hidden || stage === 5 || movement || chapterReveal) return;
  if (stage > 0) void prepareCard();
  autoTimer = window.setTimeout(() => advanceOne(), 5000);
}

function finish(to, animate = false, autoplay = true) {
  if (movement) cancelAnimationFrame(movement.frame);
  movement = null;
  stopChapterReveal();
  allowAutoplay = autoplay;
  stage = to;
  postcard.classList.remove('is-travelling', 'is-entering');
  art.arrived(stage);
  renderChapter(animate);
  if (stage === 5 && !keepsake.open) {
    void openKeepsake();
  } else if (stage !== 5 && keepsake.open) {
    keepsake.close();
  }
  scheduleAutoAdvance();
}

function enterScene() {
  openingActive = false;
  if (stage !== 0 || motion.matches || document.hidden) {
    scheduleAutoAdvance();
    return;
  }
  const duration = 2400 / speed;
  const started = performance.now();
  postcard.style.setProperty('--entry-duration', `${duration}ms`);
  postcard.classList.add('is-entering');
  advance.setAttribute('aria-disabled', 'true');
  art.enter(0);
  startChapterReveal();
  movement = { to: 0, frame: 0 };
  const frame = now => {
    const t = Math.min(1, (now - started) / duration);
    art.enter(t);
    if (t < 1) {
      movement.frame = requestAnimationFrame(frame);
      return;
    }
    movement = null;
    postcard.classList.remove('is-entering');
    if (!chapterReveal) advance.removeAttribute('aria-disabled');
    scheduleAutoAdvance();
  };
  movement.frame = requestAnimationFrame(frame);
}

function advanceOne({ instant = false } = {}) {
  const now = performance.now();
  if (openingActive || stage === 5 || movement || chapterReveal || now - lastAdvance < 240) return;
  clearAutoAdvance();
  lastAdvance = now;
  const to = stage + 1;
  const noMotion = instant || motion.matches || document.hidden;
  if (to === 5 || noMotion) {
    finish(to);
    return;
  }
  advance.setAttribute('aria-disabled', 'true');
  postcard.classList.add('is-travelling');
  chapter.style.setProperty('--travel-speed', speed);
  chapter.classList.add('departing');
  const started = performance.now();
  const duration = 1740 / speed;
  movement = { to, frame: 0 };
  const frame = now => {
    const t = Math.max(0, Math.min(1, (now - started) / duration));
    art.move(stage, to, t);
    if (t === 1) finish(to, true);
    else movement.frame = requestAnimationFrame(frame);
  };
  movement.frame = requestAnimationFrame(frame);
}

postcard.addEventListener('click', event => {
  if (window.getSelection()?.toString()) return;
  advanceOne({ instant: event.detail === 0 });
});
replay.addEventListener('click', event => {
  event.stopPropagation();
  openingActive = true;
  finish(0);
  playOpening(app, gift.openingName || gift.name, motion, enterScene);
});
cardRetry.addEventListener('click', prepareCard);
keepsake.addEventListener('close', () => {
  if (stage === 5 && !keepsake.open) {
    keepsakeViewed = true;
    finish(4, false, false);
  }
});

// 横向轻推也可前进，纵向手势留给浏览器滚动。
let touch = null;
landscape.addEventListener('pointerdown', event => {
  if (movement || chapterReveal || stage > 3 || !event.isPrimary || event.button !== 0) return;
  touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
  landscape.setPointerCapture(event.pointerId);
});
landscape.addEventListener('pointerup', event => {
  if (touch?.id !== event.pointerId) return;
  const dx = Math.abs(event.clientX - touch.x);
  const dy = Math.abs(event.clientY - touch.y);
  touch = null;
  if (dx > 24 && dx > dy * 1.35) advanceOne();
});
for (const type of ['pointercancel', 'lostpointercapture']) landscape.addEventListener(type, () => { touch = null; });

function stopChapterReveal() {
  if (!chapterReveal) return;
  chapterReveal.cancel();
  chapterReveal = null;
  if (!movement) advance.removeAttribute('aria-disabled');
}

function settleMovement() {
  if (movement) finish(movement.to);
  stopChapterReveal();
}

window.addEventListener('resize', () => {
  if (!chapterReveal) return;
  stopChapterReveal();
  scheduleAutoAdvance();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) settleMovement();
  scheduleAutoAdvance();
});
function onMotionChange() {
  if (!motion.matches) return;
  settleMovement();
  scheduleAutoAdvance();
}
if (motion.addEventListener) motion.addEventListener('change', onMotionChange);
else if (motion.addListener) motion.addListener(onMotionChange);

finish(0);

if (openingActive) {
  playOpening(app, gift.openingName || gift.name, motion, enterScene);
}

if (import.meta.env.DEV) {
  const params = new URLSearchParams(location.search);
  if (['debug', 'stage', 'speed'].some(key => params.has(key))) {
    void import('./debug.js').then(({ mountDebug }) => mountDebug({
      params, stations, app, progress, advanceOne, getStage: () => stage,
      jump(to) { finish(to); },
      setSpeed(value) { speed = value; },
    }));
  }
}
