// 车轮、道路和贺卡共用同一套矢量几何。
export const routeStart = [120, 552];
const routeCurve = 'C225 493 338 565 458 511 C568 461 428 417 536 380 C615 352 711 366 753 310';
const road = `M-82 714 C32 621 59 587 ${routeStart.join(' ')} ${routeCurve}`;
export const route = `M${routeStart.join(' ')} ${routeCurve}`;
export const stops = [0, 0, 0.16, 0.34, 0.485, 0.485];
export const opening = { x: 278, y: 464, zoom: 3.62 };
const radius = 42;
const traceY = opening.y - opening.zoom * radius;
const inkSpots = ['#dac06d', '#f6e4b2', '#a96a42', '#f7eccd'];

export const lead = `M${opening.x} ${traceY} C319 308 360 324 399 344 C412 351 419 344 426 335`;
const initialsInk = 'M426 335 L426 411 Q426 436 448 436 H477 M485 335 H539 M522 335 V405 Q522 436 497 436 Q479 436 479 416 M560 335 H614 M597 335 V404 Q597 436 572 436 Q552 436 552 416';
export const traceExit = `M552 416 C552 459 611 450 622 474 C638 519 530 537 458 511 C338 565 225 493 ${routeStart.join(' ')}`;

function initialsPaths(initials) {
  // 预留给原始姓名缩写的手写笔画。改名时，从所设缩写的轮廓描出。
  if (initials === 'LJJ') return `<path id="ink-letters" d="${initialsInk}"/>`;
  return '<text id="ink-type" x="422" y="435" font-size="112" font-family="Georgia, serif" letter-spacing="4"/>';
}

function noise(seed) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function grassPatch(x, y, spread, count, seed) {
  return Array.from({ length: count }, (_, i) => {
    const n = seed + i * 5;
    const px = x + (noise(n) - 0.5) * spread;
    const py = y + (noise(n + 1) - 0.5) * spread * 0.43;
    const size = 5 + noise(n + 2) * (py > 560 ? 24 : 13);
    const sway = (noise(n + 3) - 0.5) * size;
    const flower = i % 5 === 0;
    return `<g transform="translate(${px.toFixed(1)} ${py.toFixed(1)})">
      <path d="M0 0q${sway.toFixed(1)} ${(-size * 0.65).toFixed(1)} ${sway.toFixed(1)} ${(-size).toFixed(1)}m${(-sway).toFixed(1)} ${size.toFixed(1)}q-2 -5 -7 -7" fill="none" stroke="${i % 3 ? '#4d6543' : '#87935b'}" stroke-width="${py > 560 ? 1.35 : 0.85}" opacity=".57"/>
      ${flower ? `<circle cx="${sway.toFixed(1)}" cy="${(-size).toFixed(1)}" r="${py > 560 ? 2.5 : 1.5}" fill="${inkSpots[i % inkSpots.length]}"/>` : ''}
    </g>`;
  }).join('');
}

function cypress(x, y, scale) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M0 2V-38" stroke="#625c44" stroke-width="1.5"/>
    <path d="M0-55C-7-52-12-25-10-9C-8 0 8 0 10-9C12-24 6-51 0-55Z" fill="#627852"/>
    <path d="M0-53Q-6-25-4-5Q-12-5-10-13Q-8-44 0-53Z" fill="#94a06e"/>
  </g>`;
}

export function landscape() {
  return `<defs>
    <linearGradient id="sky" x2="0" y2="1" gradientUnits="objectBoundingBox">
      <stop offset="0" stop-color="#f7efdb"/><stop offset=".39" stop-color="#f7efdb"/><stop offset=".74" stop-color="#f2dbad"/><stop offset="1" stop-color="#e4c69b"/>
    </linearGradient>
    <linearGradient id="near-field" x2="0" y2="1">
      <stop stop-color="#b7b67e"/><stop offset="1" stop-color="#839363"/>
    </linearGradient>
    <linearGradient id="road-edge" x2=".9" y2="0"><stop stop-color="#bb9b6e"/><stop offset="1" stop-color="#ceb887"/></linearGradient>
    <radialGradient id="sun-wash"><stop stop-color="#fff0bc" stop-opacity=".9"/><stop offset="1" stop-color="#fff0bc" stop-opacity="0"/></radialGradient>
    <linearGradient id="engraving" x2="0" y2="1"><stop stop-color="#d1ae75"/><stop offset="1" stop-color="#93613c"/></linearGradient>
  </defs>
  <path fill="url(#sky)" d="M0 0h900v660H0z"/>
  <g id="distance">
    <circle cx="598" cy="292" r="143" fill="url(#sun-wash)"/>
    <circle cx="598" cy="292" r="42" fill="#f5d99b" opacity=".82"/>
    <path d="M502 255q36-8 73-4m69 39q42-9 102-4m-179 24q44-7 77-4M189 307q53-8 86-4m-148 29q32-7 55-5" fill="none" stroke="#fff6dc" stroke-width="1.5" opacity=".82"/>
    <path d="M0 415C133 326 195 362 281 386C395 420 450 350 530 337C591 328 640 360 704 348C773 335 834 285 900 306V660H0Z" fill="#c6bd91"/>
    <path d="M0 409C154 369 203 422 326 408S469 364 552 380S756 390 800 369S868 347 900 349V660H0Z" fill="#a8a778"/>
    <path d="M0 435C138 403 235 449 371 410S499 383 596 413S744 402 819 387S881 389 900 381V660H0Z" fill="#939763"/>
    <path d="M0 454C114 411 211 462 332 447S477 401 548 409S651 465 736 427S841 390 900 427V660H0Z" fill="url(#near-field)"/>
    <path d="M752 310q20 -17 51 -21" fill="none" stroke="#ddc99d" stroke-width="3"/>
    <g transform="translate(675 361)">
      <path d="M-5 14Q24 5 62 11" fill="none" stroke="#70744d" opacity=".4"/>
      <path d="M0-12H31V10H0Z" fill="#e6ce9d"/><path d="M31-12l13 2v17l-13 3" fill="#b7a178"/>
      <path d="M-5-12L7-25h23l16 15l-15-2Z" fill="#a3614b"/>
      <path d="M10-5h6v5h-6zM22 0h5v10h-5z" fill="#826f53"/>
    </g>
    ${cypress(661, 365, 0.64)}${cypress(654, 367, 0.43)}${cypress(723, 365, 0.67)}
    <path d="M16 467C124 431 247 472 343 450S462 419 495 424M1 482C145 443 243 492 364 460M580 425C653 451 684 468 754 445S873 427 900 443M643 473C730 473 793 440 900 462" fill="none" stroke="#e0ca8e" stroke-width="2" opacity=".68"/>
    <path d="M610 493C760 476 811 451 900 480M582 504C695 510 797 475 900 496M649 530C767 510 840 513 900 539" fill="none" stroke="#697e59" opacity=".47" stroke-width="1.1"/>
    <path d="M0 536C52 511 117 498 176 504M0 550C63 524 105 519 158 517M0 517C76 483 151 487 196 491" fill="none" stroke="#e1cc92" opacity=".55" stroke-width="1"/>
  </g>
  <path id="road" d="${road}" fill="none" stroke="url(#road-edge)" stroke-width="26"/>
  <path d="${road}" fill="none" stroke="#e5ca97" stroke-width="21"/>
  <path d="${road}" fill="none" stroke="#f4dfae" stroke-width="12" opacity=".54"/>
  <path d="M0 608C102 569 209 623 334 605C470 585 513 545 624 549C720 553 826 508 900 535V660H0Z" fill="#95a16c" opacity=".45"/>
  <path d="M0 637C70 613 132 608 208 625C338 655 444 575 545 585C660 595 739 550 900 588V660H0Z" fill="#73875e" opacity=".71"/>
  <path d="M46 653C146 612 193 666 305 643S481 591 576 608M543 609q140 2 233-24t124 5" fill="none" stroke="#bac18a" opacity=".74"/>
  ${grassPatch(18, 584, 110, 29, 12)}${grassPatch(155, 607, 140, 38, 160)}
  ${grassPatch(321, 641, 185, 38, 370)}${grassPatch(558, 599, 190, 39, 575)}
  ${grassPatch(762, 562, 178, 30, 790)}${grassPatch(349, 483, 120, 23, 955)}
  ${grassPatch(574, 481, 98, 21, 1080)}${grassPatch(69, 500, 109, 16, 1190)}
  <g fill="none" stroke="#75805b" opacity=".8" stroke-linecap="round">
    <path d="M731 326q7-6 13 0q6-6 12-2M759 311q4-3 8 1q5-4 9-1"/>
  </g>`;
}

function wheel(id, x) {
  const spokes = Array.from({ length: 24 }, (_, i) => {
    const angle = i * Math.PI / 12;
    const endX = (Math.sin(angle) * 37).toFixed(2);
    const endY = (Math.cos(angle) * 37).toFixed(2);
    return `<path d="M${i % 2 ? '-3 2' : '3 -2'}L${endX} ${endY}"/>`;
  }).join('');
  return `<g transform="translate(${x} 0)">
    <g id="${id}">
      <circle r="39" fill="#f9edd3" fill-opacity=".38" stroke="#2e3c32" stroke-width="5"/>
      <circle r="40.4" fill="none" stroke="#697264" stroke-width=".7" stroke-dasharray="1 2.2"/>
      <circle r="36.4" fill="none" stroke="#f6e5b8" stroke-width="1.5"/>
      <g stroke="#566255" stroke-width=".58" opacity=".82">${spokes}</g>
      <path d="M-10-39a40 40 0 0 1 17 0" fill="none" stroke="#b48058" stroke-width="1.6"/>
      <circle r="4.3" fill="#3c4e3e"/><circle r="1.9" fill="#d9bf87"/>
      ${x === 0 ? '<circle id="wheel-pin" cy="-42" r="2.5" fill="#c08550"/>' : ''}
    </g>
  </g>`;
}

export function bicycle() {
  return `<g id="bicycle">
    <ellipse id="bike-shadow" cx="57" cy="43" rx="104" ry="7" fill="#48583f" opacity=".19"/>
    ${wheel('rear-wheel', 0)}${wheel('front-wheel', 112)}
    <g id="bike-frame" stroke-linecap="round" stroke-linejoin="round">
      <path d="M0 0L43-53L59 0L0 0M43-53L89-52L59 0M89-52l23 52" fill="none" stroke="#694837" stroke-width="6.4"/>
      <path d="M1-1L43-54L59-1L1-1M43-54l45 1L59-1M90-51l22 49" fill="none" stroke="#ad634a" stroke-width="3.9"/>
      <path d="M25-32l17-21m8 0l36 .9M65-12l21-35" stroke="#f2be89" stroke-width=".8"/>
      <path d="M43-53l-4-14M89-52l-3-17l12-10h17" fill="none" stroke="#405345" stroke-width="3.2"/>
      <path d="M111-79h11q5 0 4 6l-5 9M28-68h24" fill="none" stroke="#544b37" stroke-width="5.6"/>
      <path d="M96-77q-12 3-15 17q-3 12 17 27" fill="none" stroke="#495c4e" stroke-width=".9"/>
      <path d="M0-5l59-5v18L0 5Z" fill="none" stroke="#435246" stroke-width="1.1"/>
      <circle cx="59" r="9" fill="#dbc495" stroke="#455546" stroke-width="1.5"/>
      <path d="M59 0l7 7h8" stroke="#36473d" stroke-width="2.6" fill="none"/>
      <path d="M-31-30q18-16 47-6m67 7q16-18 42-10" fill="none" stroke="#dcc390" stroke-width="2.2"/>
      <path d="M75-40l9-14" stroke="#f1dbac" stroke-width="3.2"/>
    </g>
  </g>`;
}

export function sceneMarkup(initials) {
  return `${landscape()}
    <g id="milestone" opacity="0" transform="translate(386 477) rotate(-5)">
      <path d="M-1 47V0" stroke="#745f43" stroke-width="4"/>
      <path d="M-24-16q24-4 49 0v36h-49z" fill="#f2dfb4" stroke="#967753" stroke-width="1.2"/>
      <path d="M-20-12h40v28h-40z" fill="none" stroke="#b8986d" stroke-width=".65"/>
      <text id="mile-number" x="0" y="10" text-anchor="middle" font-family="Georgia, serif" font-size="21" fill="#71483b"/>
    </g>
    <rect id="paper-wash" width="900" height="660" fill="#f7efdb" opacity=".8"/>
    ${bicycle()}
    <g id="signature" fill="none" stroke="url(#engraving)" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" opacity="0">
      <path id="ink-lead" d="${lead}"/>
      ${initialsPaths(initials)}
      <path id="ink-exit" d="${traceExit}" stroke="#d3aa70"/>
      <circle id="ink-tip" r="3" stroke="none" fill="#b47745"/>
    </g>`;
}

export function cardArt() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 220 900 440" width="900" height="440">
    ${landscape()}
    <g transform="translate(239 535) rotate(3) scale(1.02)">${bicycle()}</g>
  </svg>`;
}
