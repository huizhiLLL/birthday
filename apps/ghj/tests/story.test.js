import test from 'node:test';
import assert from 'node:assert/strict';
import { createStory, litHoldDuration } from '../src/story.js';
import { createCameraOrbit } from '../src/coast/orbit.js';
import { composition } from '../src/scene.js';
import { tideLevel } from '../src/tide.js';
import { gift, publicUrl, validateGift } from '../src/config.js';

function advance(story, seconds, onTick = () => {}) {
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    onTick(i);
    story.tick(1 / 60);
  }
}

test('序幕保留停留时间，后台时间跳跃不会消耗整个序幕', () => {
  const story = createStory();
  advance(story, 3);
  story.tick(300);
  assert.equal(story.state.phase, 'intro');
  advance(story, 0.4);
  assert.equal(story.state.phase, 'night');
});

test('灯塔出场完成后等待 5 秒才开始自动变亮', () => {
  const story = createStory();
  story.go('night');
  const initialLight = story.state.light;
  advance(story, 7.35);
  assert.equal(story.state.light, initialLight);
  assert.equal(story.state.phase, 'night');
  advance(story, 0.4);
  assert.ok(story.state.light > initialLight);
  assert.equal(story.state.phase, 'lighting');
});

test('手动点灯不用等待自动变亮', () => {
  const story = createStory();
  story.go('night');
  advance(story, 2.4);
  const initialLight = story.state.light;
  assert.equal(story.tap(), true);
  advance(story, 0.5);
  assert.ok(story.state.light > initialLight);
  assert.ok(story.state.nightTime < 7.36);
});

test('减少动态效果时从灯塔直接出场开始等待 5 秒', () => {
  const story = createStory();
  story.go('night');
  const initialLight = story.state.light;
  for (let i = 0; i < 300; i++) story.tick(1 / 60, true);
  assert.equal(story.state.light, initialLight);
  story.tick(0.1, true);
  assert.ok(story.state.light > initialLight);
});

test('不点灯也能走到经文，经文和后面的阅读不自动推进', () => {
  const story = createStory();
  advance(story, 38);
  assert.equal(story.state.phase, 'verse');
  for (const phase of ['thanks', 'age', 'wish', 'card']) {
    assert.equal(story.next(phase), true);
    advance(story, 120);
    assert.equal(story.state.phase, phase);
  }
  assert.equal(story.next('night'), false);
});

test('频繁点击有反馈且会加速，不能跳过最短点灯演出', () => {
  const story = createStory();
  story.go('night');
  assert.equal(story.tap(), true);
  assert.equal(story.state.pulse, 1);
  assert.equal(story.tap(), false);
  advance(story, 4.35, () => story.tap());
  assert.equal(story.state.phase, 'lighting');
  for (let frame = 0; frame < 120 && story.state.phase === 'lighting'; frame++) {
    story.tap();
    story.tick(1 / 60);
  }
  assert.equal(story.state.phase, 'lit');
  assert.equal(story.state.light, 1);
  assert.equal(story.tap(), false);
  advance(story, 1.98);
  assert.equal(story.state.phase, 'lit');
  advance(story, 0.05);
  assert.equal(story.state.phase, 'strength');
  advance(story, 2.4);
  assert.equal(story.state.phase, 'verse');
});

test('亮灯停留继承上一帧的镜头速度并逐渐停稳', () => {
  const orbit = createCameraOrbit();
  const dt = 1 / 120;
  const previous = orbit(.87, dt, null);
  const last = orbit(.88, dt, null);
  const speed = (last - previous) / dt;
  assert.ok(speed < 0);
  assert.equal(orbit(.88, 0, 0), last);
  const first = orbit(.89, dt, dt / litHoldDuration);
  assert.ok(Math.abs((first - last) / dt - speed) < 0.0001);
  const midpoint = orbit(1, dt, .5);
  assert.ok(midpoint < first);
  const almostStopped = orbit(1, dt, 1 - dt / litHoldDuration);
  const stopped = orbit(1, dt, 1);
  assert.ok(Math.abs((stopped - almostStopped) / dt) < 0.0001);
  assert.equal(orbit(1, dt, 1), stopped);
  assert.equal(orbit(0, dt, null), Math.PI / 10);
});

test('调试可以锁定光照并恢复自动播放', () => {
  const story = createStory();
  story.setLight(0.66);
  advance(story, 30);
  assert.equal(story.state.phase, 'lighting');
  assert.equal(story.state.light, 0.66);
  story.setLight(null);
  advance(story, 15);
  assert.equal(story.state.phase, 'verse');
});

test('部署配置不接受本地地址、示例域名或伪造年龄', () => {
  assert.equal(validateGift(gift), gift);
  const draft = { ...gift, age: null, url: '' };
  assert.equal(validateGift(draft), draft);
  for (const url of ['http://github.com/', 'https://127.0.0.1/', 'https://localhost/', 'https://example.org./', 'https://user@github.com/']) {
    assert.equal(publicUrl(url), '');
  }
  assert.equal(publicUrl('https://github.com/'), 'https://github.com/');
  assert.throws(() => validateGift({ ...gift, age: -1 }), /age/);
});

test('灯点和海平线在窄屏、横屏与卡片构图内', () => {
  for (const [width, height, card] of [[280, 360], [390, 844], [844, 390], [1440, 900], [1440, 2160, true]]) {
    const layout = composition(width, height, card);
    assert.ok(layout.x > 0 && layout.x < width);
    assert.ok(layout.lampY > 0 && layout.lampY < layout.horizon);
    assert.ok(layout.horizon < layout.baseline && layout.baseline < height);
  }
});

test('潮水由 GHJ 轮廓下方开始，浪间回落并在序幕结束前灌满', () => {
  assert.ok(tideLevel(0) > 245);
  assert.ok(tideLevel(1.07) > tideLevel(0.82));
  assert.ok(tideLevel(1.92) > tideLevel(1.68));
  assert.ok(tideLevel(2.77) > tideLevel(2.56));
  assert.ok(tideLevel(3.21) < 20);
  assert.equal(tideLevel(3.4), tideLevel(3.21));
});
