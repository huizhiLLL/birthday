import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import '@fontsource/gloock/latin-400.css';
import '@fontsource/explora/latin-400.css';
import '@fontsource/noto-serif-sc/400.css';
import './style.css';
import { gift, hasAge, publicUrl } from './config.js';
import { createStory, clamp, lighthouseEntrance, litHoldDuration } from './story.js';
import { composition, paintScene } from './scene.js';
import { paintTide, tideSize } from './tide.js';
import postcardUrl from './assets/coast/postcard.jpg?url';

const $ = id => document.getElementById(id);
const root = $('experience');
const canvas = $('sea');
const coastCanvas = $('coast');
const ctx = canvas.getContext('2d', { alpha: false });
const tide = $('tide');
const tideScale = Math.min(window.devicePixelRatio || 1, 1.5);
tide.width = Math.ceil(tideSize.width * tideScale);
tide.height = Math.ceil(tideSize.height * tideScale);
const tideContext = tide.getContext('2d');
tideContext?.scale(tideScale, tideScale);
const story = createStory();
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const sections = ['intro', 'night', 'scripture', 'thanks', 'age', 'wish', 'card'];
const sectionFor = { lighting: 'night', strength: 'scripture', verse: 'scripture' };
const headingFor = { night: 'night-title', strength: 'strength', verse: 'strength', thanks: 'thanks-title', age: 'age-title', wish: 'wish-title', card: 'card-title' };
let config = gift;
let activePhase;
let introLeaving = false;
let cardJob = 0;
let cardUrl = '';
let cardModule;
let coastLoad;
let coast;
let raf = 0;
let last = 0;
let renderedAt = 0;
let tideRenderedAt = -Infinity;
let lastTideTime = -1;
let worldTime = 0;
let reducedMotion = motion.matches;
let viewport = { width: 1, height: 1, dpr: 1 };
let lastLight = -1;
let lastPulse = -1;

const fontWarmup = document.fonts ? Promise.allSettled([
  document.fonts.load('500 100px "Cormorant Garamond"'),
  document.fonts.load('400 100px Gloock'),
  document.fonts.load('400 100px Explora'),
]) : Promise.resolve();
fontWarmup.then(() => { lastTideTime = -1; });

function warmCard() {
  cardModule ??= import('./card.js').catch(error => {
    cardModule = undefined;
    throw error;
  });
  return cardModule;
}

function warmCoast() {
  if (coastLoad || !('WebGL2RenderingContext' in window)) return;
  coastLoad = import('./coast/index.js').then(({ createCoast }) => createCoast(coastCanvas)).then(view => {
    coast = view;
    coast.resize(viewport.width, viewport.height);
    lastLight = -1;
  }).catch(error => {
    if (import.meta.env.DEV) console.info('3D coast unavailable:', error.message);
  });
}

function positionLantern({ x, lampY, y = lampY, horizon }) {
  root.style.setProperty('--lamp-x', `${x}px`);
  root.style.setProperty('--lamp-y', `${y}px`);
  viewport.horizon = horizon;
}

function fillText() {
  lastTideTime = -1;
  const dedication = `For ${config.romanName} · Birthday ${config.year}`;
  document.title = dedication;
  const strings = {
    dedication, mark: config.initials, edition: `BIRTHDAY ${config.year}`,
    'outline-mark': config.initials,
    'verse-lead': config.verseLead, 'verse-ref': config.reference,
    'age-old': hasAge(config.age) && config.age > 1 ? String(config.age - 1) : '',
    'age-new': hasAge(config.age) ? String(config.age) : '✧',
    'spoken-age': hasAge(config.age) ? `${config.age} 岁` : '',
    'card-title': `给${config.name}的生日贺卡`,
  };
  for (const [id, text] of Object.entries(strings)) $(id).textContent = text;
  const word = document.createElement('span');
  word.className = 'sr-only';
  word.textContent = config.strength;
  const letters = document.createElement('span');
  letters.className = 'strength-letters';
  letters.setAttribute('aria-hidden', 'true');
  const glyphs = Array.from(config.strength);
  letters.append(...glyphs.map((glyph, index) => {
    const letter = document.createElement('span');
    letter.textContent = glyph;
    letter.style.setProperty('--letter-start', `${.18 + .96 * index / Math.max(1, glyphs.length - 1)}s`);
    return letter;
  }));
  $('strength').replaceChildren(word, letters);
  $('age').classList.toggle('age-unset', !hasAge(config.age));
  $('card-image').alt = `给${config.name}的竖版生日贺卡。金色灯塔照亮夜海，贺卡上有生日祝福和经文。`;
  for (const [id, lines] of [['thanks-copy', config.thanks], ['wish-copy', config.wish], ['sea-words', config.seaWords]]) {
    $(id).replaceChildren(...lines.map(text => {
      const node = document.createElement(id === 'sea-words' ? 'span' : 'p');
      node.textContent = text;
      return node;
    }));
  }
}

function resetCard() {
  cardJob++;
  $('raw-view').hidden = true;
  document.body.classList.remove('image-open');
  $('experience').removeAttribute('inert');
  $('raw-image').removeAttribute('src');
  $('card-image').hidden = true;
  $('card-image').removeAttribute('src');
  $('save').hidden = true;
  $('save').removeAttribute('href');
  $('full-image').hidden = true;
  $('retry').hidden = true;
  $('card-status').textContent = '';
  if (cardUrl) URL.revokeObjectURL(cardUrl);
  cardUrl = '';
}

async function renderCard() {
  resetCard();
  const job = cardJob;
  const figure = $('card-image').parentElement;
  figure.setAttribute('aria-busy', 'true');
  $('card-status').textContent = '正在绘制贺卡…';
  try {
    const signatureFont = document.fonts?.load('400 42px "Noto Serif SC"', `重温礼物${config.sender}`).catch(() => {});
    const [module] = await Promise.all([warmCard(), fontWarmup, signatureFont]);
    if (job !== cardJob) return;
    const png = await module.makeCard(config, postcardUrl);
    if (job !== cardJob || story.state.phase !== 'card') return;
    cardUrl = URL.createObjectURL(png);
    const probe = new Image();
    await new Promise((resolve, reject) => {
      probe.onload = resolve;
      probe.onerror = reject;
      probe.src = cardUrl;
    });
    if (job !== cardJob) return;
    const image = $('card-image');
    image.src = cardUrl;
    image.hidden = false;
    $('save').download = `${config.initials}-Birthday-${config.year}.png`;
    $('save').href = cardUrl;
    $('save').hidden = /MicroMessenger/i.test(navigator.userAgent);
    $('full-image').hidden = false;
    const missing = [!hasAge(config.age) && '年龄', !publicUrl(config.url) && '正式二维码'].filter(Boolean);
    $('card-status').textContent = missing.length ? `预览图 · ${missing.join('、')}待填写` : '';
  } catch (error) {
    if (job !== cardJob) return;
    $('card-status').textContent = error.message?.includes('网址太长') ? error.message : '贺卡暂时无法生成，请重试。';
    $('retry').hidden = false;
  } finally {
    if (job === cardJob) figure.setAttribute('aria-busy', 'false');
  }
}

function showPhase(phase, replay = false) {
  if (phase === activePhase && !replay) return;
  const previous = activePhase;
  const target = sectionFor[phase] ?? phase;
  const oldTarget = sectionFor[previous] ?? previous;
  introLeaving = !replay && target === 'night' && (previous === 'intro' || introLeaving);
  root.classList.toggle('intro-leaving', introLeaving);
  root.dataset.phase = phase;
  document.body.dataset.phase = phase;
  for (const id of sections) $(id).hidden = id !== target && !(id === 'intro' && introLeaving);
  $('intro').toggleAttribute('inert', phase !== 'intro');
  $('intro').setAttribute('aria-hidden', String(phase !== 'intro'));
  activePhase = phase;
  $('scripture').classList.toggle('strength-only', phase === 'strength');
  $('verse-lead').setAttribute('aria-hidden', String(phase === 'strength'));
  $('verse-ref').setAttribute('aria-hidden', String(phase === 'strength'));
  $('scripture').querySelector('button').inert = phase === 'strength';
  if (phase === 'intro') {
    worldTime = 0;
    lastTideTime = -1;
    tideRenderedAt = -Infinity;
    tide.parentElement.classList.remove('has-tide');
    warmCard().catch(() => {});
    warmCoast();
  }
  if (previous === 'card') resetCard();
  if (phase === 'card') renderCard();
  if (replay && target === oldTarget) {
    const section = $(target);
    section.hidden = true;
    void section.offsetWidth;
    section.hidden = false;
  }
  if (oldTarget !== target) window.scrollTo(0, 0);
  const focus = headingFor[phase];
  const debugHasFocus = import.meta.env.DEV && document.activeElement?.closest('#dev-tools');
  if (focus && (oldTarget !== target || replay) && !debugHasFocus) {
    $(focus).focus({ preventScroll: true });
  }
}

function resize() {
  const width = Math.max(1, canvas.clientWidth);
  const height = Math.max(1, canvas.clientHeight);
  const dpr = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(2_500_000 / (width * height)));
  if (viewport.width === width && viewport.height === height && viewport.dpr === dpr) return;
  viewport = { width, height, dpr };
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  coast?.resize(width, height);
  positionLantern(composition(width, height));
  lastLight = -1;
}

function paintIntro(now, elapsed) {
  const time = reducedMotion ? 2.6 : elapsed;
  if (!tideContext || time === lastTideTime || now - tideRenderedAt < 29) return;
  paintTide(tideContext, config.initials, time);
  tide.parentElement.classList.add('has-tide');
  tideRenderedAt = now;
  lastTideTime = time;
}

function frame(now) {
  raf = 0;
  if (document.hidden) return;
  const dt = last ? (now - last) / 1000 : 0;
  last = now;
  worldTime += Math.min(dt, 0.1);
  story.tick(dt, reducedMotion);
  const { phase, elapsed, nightTime, light, pulse } = story.state;
  showPhase(phase);
  if (phase === 'intro') paintIntro(now, elapsed);
  else if (introLeaving) paintIntro(now, 3.4 + nightTime);
  if (introLeaving) {
    const p = clamp(nightTime / 1.12);
    const crest = viewport.height + 73 + (viewport.horizon - viewport.height - 73) * (1 - (1 - p) ** 2);
    root.style.setProperty('--reveal-y', `${crest}px`);
    if (p === 1 || reducedMotion) {
      introLeaving = false;
      root.classList.remove('intro-leaving');
      $('intro').hidden = true;
    }
  }
  const level = Math.round(clamp(light) * 100) / 100;
  const flash = reducedMotion ? 0 : Math.round(pulse * 20) / 20;
  const atNight = phase === 'night' || phase === 'lighting';
  const reveal = atNight && !reducedMotion ? lighthouseEntrance(nightTime) : 1;
  const litOrbit = phase === 'lit' ? clamp(elapsed / litHoldDuration) : atNight || phase === 'intro' ? null : 1;
  const beacon = $('beacon');
  if (atNight && beacon.disabled !== (reveal < 1)) beacon.disabled = reveal < 1;
  const changed = level !== lastLight || flash !== lastPulse;
  if (changed || (phase !== 'intro' && phase !== 'card' && !reducedMotion && now - renderedAt > 31)) {
    const view = { light: level, time: reducedMotion ? 0 : worldTime, motion: !reducedMotion, reveal, litOrbit };
    let marker;
    if (coast) {
      try { marker = coast.render(view); } catch (error) {
        if (import.meta.env.DEV) console.info('3D coast frame failed:', error.message);
      }
      if (!marker) {
        coast.dispose();
        coast = undefined;
      }
    }
    coastCanvas.classList.toggle('is-visible', Boolean(marker));
    const width = viewport.width;
    const height = viewport.height;
    positionLantern(marker || (ctx ? paintScene(ctx, width, height, view) : composition(width, height)));
    if (changed) {
      root.style.setProperty('--light', level);
      root.style.setProperty('--pulse', flash);
    }
    renderedAt = now;
    lastLight = level;
    lastPulse = flash;
  }
  raf = requestAnimationFrame(frame);
}

fillText();
resize();
if ('ResizeObserver' in window) new window.ResizeObserver(resize).observe(canvas);
window.addEventListener('resize', resize, { passive: true });
const onMotionChange = () => {
  reducedMotion = motion.matches;
  lastLight = -1;
};
if (typeof motion.addEventListener === 'function') motion.addEventListener('change', onMotionChange);
else motion.addListener(onMotionChange);
document.addEventListener('visibilitychange', () => {
  last = 0;
  document.body.classList.toggle('is-paused', document.hidden);
  if (document.hidden) {
    cancelAnimationFrame(raf);
    raf = 0;
  } else if (!raf) raf = requestAnimationFrame(frame);
});
$('beacon').addEventListener('click', () => story.tap());
root.querySelectorAll('[data-next]').forEach(button => button.addEventListener('click', () => {
  if (story.next(button.dataset.next)) showPhase(story.state.phase);
}));
$('restart').addEventListener('click', () => {
  story.go('intro');
  showPhase('intro');
});
$('retry').addEventListener('click', renderCard);
$('full-image').addEventListener('click', () => {
  if (!cardUrl) return;
  $('raw-image').src = cardUrl;
  $('raw-view').hidden = false;
  root.setAttribute('inert', '');
  document.body.classList.add('image-open');
  $('raw-close').focus();
});
function closeRaw() {
  $('raw-view').hidden = true;
  root.removeAttribute('inert');
  document.body.classList.remove('image-open');
  $('raw-image').removeAttribute('src');
  if (!$('full-image').hidden) $('full-image').focus({ preventScroll: true });
}
$('raw-close').addEventListener('click', closeRaw);
document.addEventListener('keydown', event => {
  if ($('raw-view').hidden) return;
  if (event.key === 'Escape') closeRaw();
  if (event.key === 'Tab') { event.preventDefault(); $('raw-close').focus(); }
});
raf = requestAnimationFrame(frame);

if (import.meta.env.DEV) {
  import('./debug.js').then(({ attachDebug }) => attachDebug({
    story,
    go(phase) {
      if (story.go(phase)) showPhase(phase, true);
    },
    getConfig: () => config,
    setConfig(next) {
      config = next;
      fillText();
      if (story.state.phase === 'card') renderCard();
    },
  }));
}
