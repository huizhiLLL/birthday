export const sceneWidth = 900;
export const sceneHeight = 660;
export const tireRadius = 42;
export const wheelbase = 112;
export const stops = [0, 182, 392, 622, 880, 880];
export const parked = { x: 178, y: 526, scale: 1.06, rotation: 0 };
export const cardPose = { ...parked, x: 290, rotation: 38 };
const inkSpots = ['#dac06d', '#f6e4b2', '#a96a42', '#f7eccd'];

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

function orchardTree(x, y, size, seed) {
  const foliage = ['#87945c', '#a3a66d', '#6d8554', '#969b62'];
  const crowns = Array.from({ length: 12 }, (_, i) => {
    const cx = (noise(seed + i * 3) - .5) * 97;
    const cy = -73 - noise(seed + i * 3 + 1) * 52 + Math.abs(cx) * .5;
    const rx = 17 + noise(seed + i * 3 + 2) * 23;
    return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * .65}" fill="${foliage[i % 4]}"/>`;
  }).join('');
  return `<g transform="translate(${x} ${y}) scale(${size})">
    <ellipse cx="12" cy="0" rx="60" ry="8" fill="#51673e" opacity=".24"/>
    <path d="M-8 0Q1-31-5-80L2-87Q11-56 6-37L10 0Z" fill="#7a6749"/>
    <path d="M0-34Q-15-48-24-77M2-47Q21-54 27-86" fill="none" stroke="#7b684c" stroke-width="3"/>
    ${crowns}
    <path d="M-42-93q7-6 16-2m20-22q15-7 26 1m3 20q13-9 27 0" fill="none" stroke="#ded197" stroke-width="1.7" opacity=".55"/>
  </g>`;
}

function stoneWall() {
  const stones = Array.from({ length: 3 }, (_, row) => Array.from({ length: 25 }, (_, i) => {
    const x = 1010 + i * 27 + (row % 2) * 9;
    const y = 508 - row * 12 + noise(i + 542) * 12;
    const fill = ['#a49673', '#b9aa87', '#c1b495', '#8c8162'][Math.floor(noise(i * 3 + row) * 4)];
    return `<path d="M${x} ${y}l3-8 18-3 6 7-2 8-23 1Z" fill="${fill}"/>`;
  }).join('')).join('');
  return `<path d="M1010 523l0-23 79-13 127 1 70 5 212-2 171 4v30Z" fill="#8b8265"/>${stones}`;
}

function fence() {
  return `<path d="M450 475C510 462 575 478 635 468l124-4m-307 19q99-16 190-6l115-6" fill="none" stroke="#a0895b" stroke-width="2"/>
    <path d="M452 468v29m55-37v32m54-30v33m55-33v29m69-35v28m70-27v29" stroke="#8d7853" stroke-width="3"/>`;
}

export function landscape() {
  return `<defs>
    <linearGradient id="sky" x2="0" y2="1">
      <stop offset=".43" stop-color="#f7efdb"/><stop offset=".75" stop-color="#f2deb1"/><stop offset="1" stop-color="#e5caa0"/>
    </linearGradient>
    <linearGradient id="verge" x2="0" y2="1"><stop stop-color="#b6b47a"/><stop offset="1" stop-color="#88935e"/></linearGradient>
    <linearGradient id="gravel" x2="0" y2="1"><stop stop-color="#bd9f72"/><stop offset=".18" stop-color="#dbc192"/><stop offset=".65" stop-color="#ead4a9"/><stop offset="1" stop-color="#c7a678"/></linearGradient>
    <radialGradient id="sun-wash"><stop stop-color="#ffedbb" stop-opacity=".95"/><stop offset="1" stop-color="#ffedbb" stop-opacity="0"/></radialGradient>
    <pattern id="road-grain" width="171" height="47" patternUnits="userSpaceOnUse">
      <path d="M9 9h7m15 16h3m7-15h13m20 22h11m9-17h7m12 13h3m43-3h9m-31 15h6m-12-31h2M4 40h5" fill="none" stroke="#99805a" stroke-linecap="round" opacity=".32"/>
      <path d="M11 21h16m27 13h17m30-16h7m27 3h18m-7 22h8M40 42h8" fill="none" stroke="#f5e1bb" stroke-linecap="round" opacity=".7"/>
    </pattern>
  </defs>
  <path fill="url(#sky)" d="M0 0h900v660H0z"/>
  <circle cx="686" cy="319" r="128" fill="url(#sun-wash)"/>
  <circle cx="686" cy="319" r="37" fill="#f6dca1"/>
  <g id="far-view">
    <path d="M470 319h113m-61 16h113m103-15h81M149 360h79m620-27h134" fill="none" stroke="#fff3d8" stroke-width="1.6" opacity=".8"/>
    <path d="M0 418C140 364 228 392 336 404S522 369 632 373S786 406 860 383S1030 350 1240 392V660H0Z" fill="#c7bf94"/>
    <path d="M0 440C167 389 224 461 422 419S601 403 705 425S879 375 994 404S1133 418 1240 394V660H0Z" fill="#a4a778"/>
  </g>
  <g id="field-view">
    <path d="M0 459C112 422 211 461 338 442S498 422 586 450S742 448 839 442S1038 433 1130 449S1250 416 1350 442V660H0Z" fill="url(#verge)"/>
    <path d="M0 490q163-48 327-22t338-5t345-7t347 11M0 504q168-38 348-16t361-5t384-7t268 12" fill="none" stroke="#d7ce96" opacity=".57" stroke-width="2"/>
    ${cypress(406, 468, .47)}${cypress(423, 468, .55)}${cypress(440, 468, .43)}
    ${orchardTree(590, 475, .47, 33)}${orchardTree(661, 477, .42, 71)}${orchardTree(717, 478, .46, 19)}
    <path d="M533 334q7-6 13 0q6-6 12-2m7-9q4-3 8 1q5-4 9-1" fill="none" stroke="#7e815d" stroke-linecap="round" opacity=".75"/>
  </g>
  <g id="roadside-view">
    ${fence()}
    ${orchardTree(754, 517, .73, 40)}${orchardTree(896, 507, .64, 210)}${orchardTree(946, 501, .49, 2)}
    ${stoneWall()}
    <g id="milestone" transform="translate(877 490) rotate(-4)" opacity="0">
      <path d="M-1 48V0" stroke="#745f43" stroke-width="4"/>
      <path d="M-24-16q24-4 49 0v36h-49z" fill="#f2dfb4" stroke="#967753" stroke-width="1.2"/>
      <path d="M-20-12h40v28h-40z" fill="none" stroke="#b8986d" stroke-width=".65"/>
      <text id="mile-number" x="0" y="10" text-anchor="middle" font-family="Georgia, serif" font-size="21" fill="#71483b"/>
    </g>
    ${grassPatch(73, 521, 140, 24, 190)}${grassPatch(355, 523, 146, 29, 138)}
    ${grassPatch(540, 520, 135, 25, 270)}${grassPatch(620, 522, 109, 21, 810)}
    ${grassPatch(1063, 523, 120, 24, 759)}${grassPatch(1309, 520, 175, 29, 1171)}
  </g>
  <path d="M0 534C210 524 327 531 476 534S717 531 900 527V623C636 627 549 612 358 623S156 618 0 627Z" fill="url(#gravel)"/>
  <path d="M0 546C218 536 300 542 462 545S748 546 900 542M0 612Q189 602 370 612T710 606Q805 607 900 612" fill="none" stroke="#f1d9ad" opacity=".72" stroke-width="2.4"/>
  <path id="moving-road" fill="url(#road-grain)" d="M0 541h900v72H0Z"/>
  <g id="foreground-view">
    <path d="M0 638C141 620 192 653 333 636S520 611 654 638S845 610 1000 636S1205 613 1360 637S1575 615 1840 636S2000 615 2140 633V660H0Z" fill="#7b8d5b"/>
    <path d="M0 655Q180 636 315 650T590 644T860 650t278-2t315 3t338-3" fill="none" stroke="#b9bd83" opacity=".71"/>
    ${grassPatch(80, 656, 170, 31, 12)}${grassPatch(348, 650, 162, 26, 140)}
    ${grassPatch(589, 655, 168, 32, 655)}${grassPatch(789, 648, 210, 31, 1203)}
    ${grassPatch(1060, 649, 215, 33, 32)}${grassPatch(1320, 659, 190, 28, 1280)}${grassPatch(1535, 648, 170, 27, 890)}${grassPatch(1735, 652, 210, 31, 250)}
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
    </g>
  </g>`;
}

export function bicycle() {
  return `<g id="bicycle">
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

export function sceneMarkup() {
  return `${landscape()}
    <ellipse id="bike-shadow" rx="101" ry="7" fill="#605139" opacity=".23"/>
    ${bicycle()}`;
}

export function cardArt(use3d = false) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 220 900 440" width="900" height="440">
    ${landscape()}
    <ellipse cx="${cardPose.x + 57}" cy="570" rx="99" ry="7" fill="#605139" opacity=".23"/>
    ${use3d ? '' : `<g transform="translate(${cardPose.x} ${cardPose.y}) scale(${cardPose.scale})">${bicycle()}</g>`}
  </svg>`;
}
