export const sceneWidth = 900;
export const sceneHeight = 660;
export const tireRadius = 42;
export const tireSection = 1.95;
export const rimInner = 34.6;
export const rimOuter = 38.8;
export const rimMarkRadius = (rimInner + rimOuter) / 2;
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
    const endX = (Math.sin(angle) * rimInner).toFixed(2);
    const endY = (Math.cos(angle) * rimInner).toFixed(2);
    return `<path d="M${i % 2 ? '-3 2' : '3 -2'}L${endX} ${endY}"/>`;
  }).join('');
  return `<g transform="translate(${x} 0)">
    <g id="${id}">
      <circle r="${rimMarkRadius}" fill="none" stroke="#222625" stroke-width="${rimOuter - rimInner}"/>
      <circle r="${tireRadius - tireSection}" fill="none" stroke="#17191a" stroke-width="${2 * tireSection}"/>
      <circle r="${rimInner + .25}" fill="none" stroke="#404844" stroke-width=".5"/>
      <g stroke="#333b36" stroke-width=".5" opacity=".85">${spokes}</g>
      <circle r="8" fill="none" stroke="#b9bfbb" stroke-width="1.45"/>
      <circle r="6.8" fill="none" stroke="#b9bfbb" stroke-width=".95" stroke-dasharray="2 1.55"/>
      <path d="M0 0L7-3M0 0L6 5M0 0L-1 7M0 0L-7 3M0 0L-6-5M0 0L1-7" stroke="#b9bfbb" stroke-width=".8"/>
      <circle r="2.4" fill="#222625"/>
      <g fill="#f4f2eb" text-anchor="middle" font-family="Arial, sans-serif" font-size="4.2" font-weight="800" font-style="italic">
        ${[-13, 105, 226].map(angle => `<text y="${1.45 - rimMarkRadius}" transform="rotate(${angle})">Branta</text>`).join('')}
      </g>
    </g>
  </g>`;
}

export function bicycle() {
  return `<g id="bicycle">
    ${wheel('rear-wheel', 0)}${wheel('front-wheel', wheelbase)}
    <g id="bike-frame" stroke-linecap="round" stroke-linejoin="round">
      <path d="M0 0L42.5-39M0 0L55 5" fill="none" stroke="#234740" stroke-width="3"/>
      <path d="M36-53L88-58l3 6-49 5L59 5h-8ZM50 3l40-47 7 9L59 9Z M84-55L92-57l5 17 17 39-4 2-22-39Z" fill="#234740"/>
      <path d="M43-52l40-4M58 1l31-37M92-37l16 31M40-47l13 45" fill="none" stroke="#568579" stroke-width="1.2"/>
      <path d="M39-51l-4-15M88-55l-2-5 11-2q8-3 11 4t-5 10h-8" fill="none" stroke="#222625" stroke-width="3.3"/>
      <path d="M26-70q7-2 18 0l3 2-19 1Z" fill="#17191a"/>
      <path d="M104-63l4-2 2 6-1 5" fill="none" stroke="#17191a" stroke-width="2.2"/>
      <path d="M0-3.7L55-3.3m-55 7L55 13.3" fill="none" stroke="#222625" stroke-width=".9"/>
      <circle cx="55" cy="5" r="8.3" fill="none" stroke="#222625" stroke-width="1.8"/>
      <path d="M48 5h14m-7-7v14m0-7 8 10h4" fill="none" stroke="#222625" stroke-width="1.8"/>
      <path d="M59-9l10-12" fill="none" stroke="#222625" stroke-width="1.65"/>
      <path d="M60-11l6-7" stroke="#b9bfbb" stroke-width="1.05" stroke-dasharray=".9 7.35"/>
      <path d="M59.5-9.5q-3-1-7-6l.1-2.7m.3 2.7q2-1.5 4-2.3 2-5.5 5.2-8 3-2.4 5.7-1.6m-8.4 17.9q-.7-3.3-3.1-4.7" fill="none" stroke="#326fa7" stroke-width="1.65"/>
      <path d="M95-59l-2 5" stroke="#222625" stroke-width="1.1"/>
      <ellipse cx="92.6" cy="-47.1" rx="1.75" ry="2.85" fill="#84a74f"/>
      <circle cx="93.2" cy="-51.4" r="2.45" fill="#84a74f"/>
      <ellipse cx="92.8" cy="-47" rx="1.05" ry="1.55" fill="#b8c779"/>
      <g fill="#d9d1b4" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-style="italic">
        <text y="2.55" font-size="8" transform="translate(73.5 -16.5) rotate(-48.5)">XDS</text>
        <text y="1.15" font-size="3.8" transform="translate(73.5 -53.9) rotate(-4.5)">AD300</text>
      </g>
    </g>
  </g>`;
}

function wildflower(x, y, height, bend, size, angle, petals) {
  return `<g transform="translate(${x} ${y})">
    <path d="M0 0Q${bend * .15} ${-height * .54} ${bend} ${-height}" fill="none" stroke="#566b44" stroke-width="1.2"/>
    <path d="M${bend * .13} ${-height * .28}q-7-7-13-5 3 6 13 5M${bend * .36} ${-height * .54}q4-8 11-9-1 6-11 9" fill="#71864e"/>
    <g transform="translate(${bend} ${-height}) rotate(${angle}) scale(${size})">
      <g fill="${petals}" stroke="#ad8759" stroke-opacity=".44" stroke-width=".45">
        ${[0, 60, 120, 180, 240, 300].map(turn => `<path d="M0 1C-4 0-4-7 0-8C4-7 4 0 0 1Z" transform="rotate(${turn})"/>`).join('')}
      </g>
      <circle r="2.8" fill="#c6924b"/><circle cx="-.55" cy="-.7" r="1.15" fill="#e4b86e"/>
    </g>
  </g>`;
}

function flyingBirds(x, y, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="#596750">
    <path d="M-19 0Q-7-6 0 1Q9-8 21-6Q9-4 4 2L1 5-2 3Q-9-2-19 0Z"/>
    <path d="M-5 17Q4 11 10 16Q17 10 26 11Q18 13 13 17L10 20 7 18Q1 15-5 17Z" opacity=".87"/>
    <path d="M29 2Q36-3 41 2Q47-4 54-3Q47-1 44 3L41 5 39 3Q34 1 29 2Z" opacity=".78"/>
  </g>`;
}

function wildflowerPatch(x, y, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <ellipse cy="8" rx="40" ry="6" fill="#687b50" opacity=".29"/>
    <g opacity=".75">${grassPatch(0, 6, 61, 13, 266)}</g>
    ${wildflower(-6, 3, 42, -3, .71, 12, '#eedcb3')}
    ${wildflower(8, 6, 35, 13, .74, -11, '#f4e5bf')}
    ${wildflower(-17, 8, 31, -12, .74, 22, '#f0d8aa')}
    ${wildflower(20, 9, 23, 10, .57, 14, '#e3bc8c')}
    ${wildflower(-1, 9, 26, 7, .93, -17, '#fbefcf')}
    ${wildflower(-14, 10, 17, -7, .55, 2, '#f7e8c3')}
  </g>`;
}

function stationDetails(cardAge) {
  const card = cardAge !== undefined;
  const placements = ['translate(118 553) scale(.85)', 'translate(135 502) scale(1.05)',
    'translate(208 433) scale(.84)', 'translate(219 490) scale(.65)'];
  const station = (index, art) => card
    ? `<g transform="${placements[index]}">${art}</g>`
    : `<g data-station="${index}" opacity="0">${art}</g>`;
  return `<g aria-hidden="true" pointer-events="none">
    ${station(0, `
      <path d="M-26 13q25-8 53 0" fill="none" stroke="#6b8056" opacity=".42" stroke-width="2"/>
      <path d="M-4 12V-27" stroke="#76664b" stroke-width="3.5"/>
      <path d="M-22-24l38-2 9 6-9 7-38 1z" fill="#dbc49a" stroke="#9b805d"/>
      <path d="M-7-19h18m-4-3 4 3-4 3" fill="none" stroke="#645746" stroke-linecap="round"/>
    `)}
    ${station(1, `<g stroke-linecap="round" stroke-linejoin="round">
      <path d="M-58 13l19-22h75l23 22z" fill="#8b9b65" stroke="#ded6ac" stroke-width="1.3"/>
      <path d="M-46 9h92M0-8v20" stroke="#ded6ac" stroke-width=".9"/>
      <path d="M-3 10V-27M9-8v-27" stroke="#746d53" stroke-width="1.7"/>
      <path d="M-3-27l12-8v12l-12 9z" fill="#e8dec0" fill-opacity=".58" stroke="#e8dec0" stroke-width=".9"/>
      <path d="M1-29v12m4-15v12m-8 0 12-9" stroke="#918a6b" stroke-width=".65"/>
      <g fill="none" stroke="#545744" stroke-width="1.8">
        <g transform="translate(-33 -2)">
          <circle cx="2" cy="-32" r="4.1"/>
          <path d="M1-28l-3 15m0 0-6 12h-4m10-12 8 10h4M0-24l-9 7m9-7 9-6 6-10"/>
          <path d="M15-40l4-6" stroke-width="1.2"/>
          <ellipse cx="21" cy="-49" rx="3.2" ry="4.5" transform="rotate(32 21 -49)" stroke-width="1.2"/>
        </g>
        <g transform="translate(30 9)">
          <circle cx="-6" cy="-33" r="4.1"/>
          <path d="M-5-29l4 15m0 0-6 12h-4m10-12 8 12h4M-4-25l-7 5-6-6m13 1 8 6"/>
          <path d="M-17-26l-5-8" stroke-width="1.2"/>
          <ellipse cx="-24" cy="-37" rx="3.1" ry="4.4" transform="rotate(-29 -24 -37)" stroke-width="1.2"/>
        </g>
      </g>
      <path d="M-8-55l5-2-1 5z" fill="#fff3d5"/><circle cx="-5" cy="-53" r="1.3" fill="#fff3d5"/>
    </g>`)}
    ${station(2, `
      <ellipse cx="0" cy="4" rx="43" ry="5" fill="#75845c" opacity=".4"/>
      ${cypress(-36, 3, .48)}${cypress(34, 4, .63)}
      <path d="M-27 3v-24l21-13 22 13v24z" fill="#d2b991"/>
      <path d="M-32-21l26-18 27 17-3 4-24-14-24 15z" fill="#98735d"/>
      <path d="M-11 3v-40l13-12 13 12V3z" fill="#efdbaf"/>
      <path d="M-15-36L2-52l17 16-4 3L2-46l-13 13z" fill="#956e57"/>
      <path d="M2-49v-14m-5 5h10" stroke="#785e4e" stroke-width="1.4"/>
      <path d="M-2 3v-12a4 4 0 0 1 8 0V3zM0-28v-5a2 2 0 0 1 4 0v5z" fill="#826b53"/>
      <path d="M1 4q13 6 23 11" fill="none" stroke="#cfba8b" stroke-width="2"/>
    `)}
    ${station(3, `
      <path id="mile-post" d="M-1 12V60" stroke="#745f43" stroke-width="4"/>
      <g transform="rotate(-4)">
        <path d="M-24-16q24-4 49 0v36h-49z" fill="#f2dfb4" stroke="#967753" stroke-width="1.2"/>
        <path d="M-20-12h40v28h-40z" fill="none" stroke="#b8986d" stroke-width=".65"/>
        <text id="mile-number" x="0" y="10" text-anchor="middle" font-family="Georgia, serif" font-size="21" fill="#71483b">${cardAge ?? ''}</text>
      </g>
    `)}
    ${card ? '' : station(4, flyingBirds(-34, -150) + wildflowerPatch(0, 0))}
  </g>`;
}

export function sceneMarkup() {
  return `${landscape()}
    ${stationDetails()}
    <ellipse id="bike-shadow" rx="101" ry="7" fill="#605139" opacity=".23"/>
    ${bicycle()}`;
}

export function cardArt(use3d = false, age = null) {
  const cardAge = Number.isInteger(age) && age > 0 ? age : '✦';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 220 900 440" width="900" height="440">
    ${landscape()}
    ${stationDetails(cardAge)}
    ${flyingBirds(590, 335, .8)}
    ${wildflowerPatch(527, 516, .9)}
    <ellipse cx="${cardPose.x + 57}" cy="570" rx="99" ry="7" fill="#605139" opacity=".23"/>
    ${use3d ? '' : `<g transform="translate(${cardPose.x} ${cardPose.y}) scale(${cardPose.scale})">${bicycle()}</g>`}
  </svg>`;
}
