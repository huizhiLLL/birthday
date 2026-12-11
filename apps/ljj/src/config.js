export const gift = {
  name: 'Jiajin',
  openingName: 'Jiajin Lin',
  initials: 'LJJ',
  age: 21,
  year: 2026,
  sender: 'by huizhiLLL',
  url: 'https://jiajin.huizhi.ink/',
  thanks: [
    '那次我在群里问球拍怎么选\n你把多的一支直接给了我\n后来一起打球，又顺手帮我换了新的手胶',
    '也许对你来说只是举手之劳\n我却一直记着\n谢谢你，也谢谢你总是这么自然地对人好',
  ],
  verseLead: '想到你给过我的善意\n我也想起了爱最初从哪里来',
  verse: 'We love because\nhe first loved us.',
  reference: '1 John 4:19',
  milestone: '愿新一岁的你\n仍有从容向前的平安\n也有发现沿途好风景的余裕',
  blessing: [
    '愿神继续带领你的脚步\n愿你在新一岁里，常常感到自己被爱\n也继续带着你那份温柔待人',
    '这个月的考试\n也愿你心里安稳，按自己的步子走',
  ],
  birthdayWish: '生日快乐，{name}！',
  cardWish: '愿恩典与平安，与你一路同行',
};

export const stations = ['出发', '感谢', '爱的源头', '新一岁', '祝福', '纪念卡'];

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
