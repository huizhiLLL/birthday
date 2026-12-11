// Measure the lines after the browser wraps the chapter, keeping the original text and markup intact.
export function revealChapterLines(chapter, speed) {
  const bounds = chapter.getBoundingClientRect();
  const rows = [];
  const range = document.createRange();
  const walker = document.createTreeWalker(chapter, NodeFilter.SHOW_TEXT);
  const wish = chapter.querySelector('.birthday-wish');
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (wish?.contains(node)) continue;
    let offset = 0;
    for (const character of node.data) {
      const start = offset;
      offset += character.length;
      if (!character.trim()) continue;
      range.setStart(node, start);
      range.setEnd(node, offset);
      for (const rect of range.getClientRects()) {
        if (!rect.width || !rect.height) continue;
        const row = rows.find(({ top, bottom }) => {
          const overlap = Math.min(bottom, rect.bottom) - Math.max(top, rect.top);
          return overlap > Math.min(bottom - top, rect.height) * .55;
        });
        if (row) {
          row.left = Math.min(row.left, rect.left);
          row.right = Math.max(row.right, rect.right);
          row.top = Math.min(row.top, rect.top);
          row.bottom = Math.max(row.bottom, rect.bottom);
        } else {
          rows.push({ left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom });
        }
      }
    }
  }
  if (!rows.length) return null;
  rows.sort((a, b) => a.top - b.top);
  const polygon = (x, top, bottom) => `polygon(0 0, 100% 0, 100% ${top}px, ${x} ${top}px, ${x} ${bottom}px, 0 ${bottom}px)`;
  const duration = Math.min(460, 2550 / rows.length);
  const gap = 76;
  const total = duration * rows.length + gap * (rows.length - 1);
  const frames = rows.flatMap((row, i) => {
    const previous = rows[i - 1];
    const next = rows[i + 1];
    const top = previous ? (previous.bottom + row.top) / 2 - bounds.top : 0;
    const bottom = next ? (row.bottom + next.top) / 2 - bounds.top : bounds.height;
    const start = i * (duration + gap);
    const left = Math.max(0, row.left - bounds.left - 5);
    const right = Math.min(bounds.width, row.right - bounds.left + 6);
    return [
      { clipPath: polygon(`${left}px`, top, bottom), offset: start / total, easing: 'cubic-bezier(.42, .08, .42, .96)' },
      { clipPath: polygon(`${right}px`, top, bottom), offset: (start + duration) / total, easing: 'steps(1, end)' },
    ];
  });
  const body = chapter.animate(frames, { delay: 120 / speed, duration: total / speed, fill: 'backwards' });
  if (!wish) return body;

  const finale = wish.animate([
    { opacity: 0, transform: 'translateY(7px)', textShadow: '0 0 0 transparent' },
    { opacity: .86, textShadow: '0 0 .6em #e0b873', offset: .48 },
    { opacity: 1, transform: 'translateY(0)', textShadow: '0 0 0 transparent' },
  ], { delay: (total + 340) / speed, duration: 820 / speed, easing: 'cubic-bezier(.17, .65, .28, 1)', fill: 'backwards' });
  return {
    finished: Promise.all([body.finished, finale.finished]),
    cancel() {
      body.cancel();
      finale.cancel();
    },
  };
}
