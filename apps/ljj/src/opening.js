// Each entry is one letter. Joined strokes overlap slightly where the pen continues.
const letters = [
  ['M23 44C38 17 102 12 109 31C115 50 57 59 46 49C39 42 48 33 61 33', 'M96 29C88 48 78 72 66 97C53 124 22 125 21 107C21 98 34 87 50 93'],
  ['M71 103Q85 95 95 80C87 96 83 107 90 106Q100 102 111 89', 'M101 65l1-2'],
  ['M111 89C118 79 133 76 134 84C135 94 122 106 114 106C106 106 108 95 111 89', 'M135 81C130 90 126 103 132 105Q139 107 153 91'],
  ['M153 91Q162 84 164 80C155 102 151 122 137 130C125 137 120 124 135 115Q149 108 176 94', 'M169 65l1-2'],
  ['M176 94Q182 88 187 80C179 96 176 107 183 106Q192 104 205 90', 'M191 66l1-2'],
  ['M205 90Q215 80 218 81L208 108C219 92 231 78 236 84C243 90 223 103 232 106Q245 106 255 94'],
  ['M302 72C281 78 280 58 293 39C311 13 340 13 338 30C335 48 307 64 302 83C297 98 284 116 271 112C264 109 267 100 274 97C288 91 307 106 325 107Q344 109 360 91'],
  ['M360 91Q366 85 370 80C362 96 359 107 366 105Q376 104 389 90', 'M375 66l1-2'],
  ['M389 90Q399 80 403 81L392 108C403 92 417 78 422 84C428 89 410 102 417 106Q431 111 451 89C456 84 459 79 458 76'],
];

const accents = [
  [0, 'M92 37Q82 64 67 96'], [1, 'M94 83Q85 99 88 105'], [2, 'M134 85Q127 100 131 105'],
  [3, 'M163 83Q154 109 143 124'], [4, 'M185 84Q179 99 181 105'], [5, 'M234 87Q235 93 230 103'],
  [6, 'M321 51Q306 66 299 90'], [7, 'M369 82Q360 99 364 104'], [8, 'M420 87Q422 93 416 103'],
];

export function playOpening(app, name, motion, onFade) {
  const opening = document.createElement('div');
  opening.className = 'name-opening';
  const hasLettering = name === 'Jiajin Lin';
  const timing = [0, 410, 590, 858, 1110, 1280, 1570, 1995, 2158];
  const duration = [410, 220, 268, 300, 220, 290, 425, 200, 350];
  const stroke = (path, start, time, weight) => `<path d="${path}" pathLength="1" stroke-width="${weight}" style="--start:${start}ms;--duration:${time}ms"/>`;
  const writing = letters.map((paths, i) => paths.map((path, j) => {
    const dot = paths.length === 2 && paths[1].includes('l1-2');
    const offset = i === 0 ? 144 : duration[i] * (dot ? .76 : .63);
    const time = paths.length === 1 ? duration[i] : j === 0 ? offset : duration[i] - offset;
    return stroke(path, timing[i] + (j === 0 ? 0 : offset), time, j && dot ? 3.4 : 2.1);
  }).join('')).join('');
  const weight = accents.map(([i, path]) => {
    const offset = i === 0 ? 195 : duration[i] * (i === 2 ? .74 : .38);
    return stroke(path, timing[i] + offset, Math.min(duration[i] * .43, duration[i] - offset), 3.65);
  }).join('');
  opening.innerHTML = `<div class="name-opening-art">
    ${hasLettering ? `<svg viewBox="4 0 473 143" role="img">${writing}${weight}</svg>` : '<p lang="en"></p>'}
  </div>`;
  const artwork = opening.querySelector('svg, p');
  if (hasLettering) artwork.setAttribute('aria-label', name);
  else artwork.textContent = name;
  const page = app.querySelector('.postcard');
  page.inert = true;
  app.append(opening);
  window.setTimeout(() => {
    opening.classList.add('leaving');
    opening.inert = true;
    onFade();
    window.setTimeout(() => {
      opening.remove();
      page.inert = false;
    }, motion.matches ? 0 : 520);
  }, motion.matches ? 550 : 2780);
}
