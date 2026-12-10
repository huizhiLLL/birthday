import { gift, hasAge, publicUrl, validateGift } from '../src/config.js';

try {
  validateGift(gift);
  if (!hasAge(gift.age) || !publicUrl(gift.url)) {
    throw new Error('请先在 src/config.js 填写真实年龄和正式 HTTPS 地址。');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
