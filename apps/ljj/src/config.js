export const gift = {
  name: 'Jiajin',
  initials: 'LJJ',
  age: null, // 确定后填写整数，例如 22。
  year: 2026,
  sender: '会枝',
  url: '', // 填入公开 HTTPS 地址后，贺卡才会印上回访二维码。
  thanks: [
    '那次我在群里问球拍怎么选，你把多的一支直接送给了我。后来一起打球，你又顺手帮我换了新的手胶。',
    '也许对你来说只是举手之劳，我却到现在还记得。谢谢你，也谢谢你总是这么自然地对人好。',
  ],
  verseLead: '想到你给过我的善意，我也想起了爱最初从哪里来。',
  verse: 'We love because he first loved us.',
  reference: '1 John 4:19',
  milestone: '愿新一岁的你，仍有从容向前的平安，也有发现沿途好风景的余裕。',
  blessing: [
    '愿神继续带领你的脚步。愿你在新一岁里，常常感到自己被爱，也继续带着你那份温柔待人。',
    '这个月的考试，也愿你心里安稳，按自己的步子走。生日快乐，{name}。',
  ],
  cardWish: '愿恩典与平安，与你一路同行。',
};

export const stations = ['车轮', '感谢', '爱的源头', '新一岁', '祝福', '纪念卡'];

export function hasAge(age) {
  return Number.isInteger(age) && age > 0;
}

export function publicUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    const local = /^(localhost|127(?:\.\d+){3}|0\.0\.0\.0|\[::1\])$/i.test(url.hostname);
    if (url.protocol === 'https:' && !local && !url.username && !url.password) return url.href;
  } catch {
    // 未配置或格式错误时，成品卡不印二维码。
  }
  return '';
}
