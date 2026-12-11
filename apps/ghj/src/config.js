export const gift = Object.freeze({
  name: '慧洁',
  romanName: 'Huijie',
  initials: 'GHJ',
  year: 2026,
  age: 24,
  url: 'https://huijie.huizhi.ink/',
  verseLead: 'I can do all this through him who gives me',
  strength: 'strength',
  reference: 'Philippians 4:13',
  thanks: [
    '在过去的相处中，很欣赏你的坚韧与认真，也感受到你待人的耐心与爱心。',
    '很感恩能够在小组中认识你。',
  ],
  wish: [
    '愿神在新的一岁里继续带领你，\n赐你前行的力量，也赐你安息的平安。',
    '愿忙碌之外仍有喜乐，\n平凡之中亦有恩典。',
  ],
  sender: 'by huizhiLLL',
  seaWords: ['paper', 'proposal', 'defense', 'pressure'],
});

export function publicUrl(value) {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return '';
    // A gift QR should lead to a public hostname, not a development address.
    if (!/^(?:[a-z\d-]+\.)+[a-z\d-]*[a-z][a-z\d-]*$/i.test(host)) return '';
    if (/\.(localhost|local|test|invalid|example)$/.test(host)) return '';
    if (/^(?:.*\.)?example\.(com|net|org)$/.test(host)) return '';
    return url.href;
  } catch {
    return '';
  }
}

export function hasAge(age) {
  return Number.isInteger(age) && age > 0 && age <= 150;
}

export function validateGift(candidate) {
  if (!candidate || typeof candidate !== 'object') throw new Error('配置须为 JSON 对象。');
  const keys = ['name', 'romanName', 'initials', 'verseLead', 'strength', 'reference', 'sender'];
  for (const key of keys) {
    if (typeof candidate[key] !== 'string' || !candidate[key].trim()) throw new Error(`${key} 不能为空。`);
  }
  for (const key of ['thanks', 'wish', 'seaWords']) {
    if (!Array.isArray(candidate[key]) || !candidate[key].every(line => typeof line === 'string')) {
      throw new Error(`${key} 须为文字数组。`);
    }
  }
  if (!Number.isInteger(candidate.year) || candidate.year < 1900 || candidate.year > 9999) throw new Error('year 须为四位年份。');
  if (candidate.age !== null && !hasAge(candidate.age)) throw new Error('age 须为空值或 1 至 150 的整数。');
  if (candidate.url !== '' && !publicUrl(candidate.url)) throw new Error('url 须留空或填写公开 HTTPS 地址。');
  return candidate;
}
