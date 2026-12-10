import { validateGift } from './config.js';
import { phases } from './story.js';
import './debug.css';

const titles = ['P0–P1 · 涨潮', 'P2 · 夜海', 'P3 · 点灯', 'P3 · 亮灯停留', 'P4 · Strength', 'P4–P5 · 经文', 'P5 · 回望', 'P5 · 年龄', 'P5 · 祝福', 'P6 · 贺卡'];

export function attachDebug({ story, go, getConfig, setConfig }) {
  const panel = document.createElement('details');
  panel.id = 'dev-tools';
  panel.innerHTML = `
    <summary>调试</summary>
    <div class="debug-controls">
      <label>阶段 <select name="phase"></select></label>
      <div class="debug-row"><button type="button" data-action="replay">重播本段</button><button type="button" data-action="card">预览贺卡</button></div>
      <label>速度 <select name="speed"><option value=".25">0.25×</option><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></label>
      <label>手动光照 <input type="range" name="light" min="0" max="1" step=".01" value=".025"><output name="level"></output></label>
      <button type="button" data-action="auto">恢复自动光照</button>
      <label>年龄 <input type="number" name="age" placeholder="未填" min="1" max="150"></label>
      <label>完整配置 <textarea name="config" rows="7" spellcheck="false"></textarea></label>
      <div class="debug-row"><button type="button" data-action="apply">应用配置</button><button type="button" data-action="read">读取当前配置</button></div>
      <output name="message" role="status"></output>
    </div>`;
  document.body.append(panel);
  const field = name => panel.querySelector(`[name="${name}"]`);
  const action = name => panel.querySelector(`[data-action="${name}"]`);
  const phase = field('phase');
  const age = field('age');
  const json = field('config');
  const message = field('message');
  const lights = field('light');
  const level = field('level');
  const stateRoot = document.getElementById('experience');
  phases.forEach((key, i) => phase.add(new Option(titles[i], key)));
  const updatePhase = () => { phase.value = story.state.phase; };
  new MutationObserver(updatePhase).observe(stateRoot, { attributes: true, attributeFilter: ['data-phase'] });
  updatePhase();
  const updateConfig = () => {
    const config = getConfig();
    age.value = config.age ?? '';
    json.value = JSON.stringify(config, null, 2);
  };
  const apply = create => {
    try {
      setConfig(validateGift(create()));
      updateConfig();
      message.value = '已应用到本次预览';
    } catch (error) {
      message.value = error.message;
    }
  };
  updateConfig();
  phase.addEventListener('change', () => go(phase.value));
  field('speed').addEventListener('change', event => {
    story.speed(Number(event.target.value));
    stateRoot.style.setProperty('--story-speed', event.target.value);
  });
  lights.addEventListener('input', () => {
    story.setLight(Number(lights.value));
    level.value = lights.value;
  });
  action('auto').addEventListener('click', () => {
    story.setLight(null);
    level.value = '自动';
  });
  age.addEventListener('change', () => apply(() => ({ ...getConfig(), age: age.value === '' ? null : Number(age.value) })));
  action('apply').addEventListener('click', () => apply(() => JSON.parse(json.value)));
  action('read').addEventListener('click', updateConfig);
  action('replay').addEventListener('click', () => go(story.state.phase));
  action('card').addEventListener('click', () => go('card'));
}
