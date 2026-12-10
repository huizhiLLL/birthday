import './debug.css';

export function mountDebug({ params, stations, app, progress, advanceOne, getStage, jump, setSpeed }) {
  const panel = document.createElement('details');
  panel.className = 'debug';
  panel.open = params.has('debug');
  panel.innerHTML = `<summary>开发调试</summary>
    <div class="debug-fields">
      <label>站点 <select name="stage"></select></label>
      <label>速度 <select name="speed"><option>.25</option><option>.5</option><option>1</option><option>1.5</option><option>2</option><option>4</option></select> ×</label>
      <button type="button" name="next">前进一站</button>
      <button type="button" name="card">预览贺卡</button>
    </div>`;
  const stages = panel.querySelector('[name=stage]');
  const speeds = panel.querySelector('[name=speed]');
  stations.forEach((name, index) => stages.add(new Option(`${index} · ${name}`, index)));
  const requestedSpeed = [...speeds.options].find(option => Number(option.value) === Number(params.get('speed')));
  speeds.value = requestedSpeed?.value ?? '1';
  setSpeed(Number(speeds.value));
  const requestedStage = Number(params.get('stage'));
  if (Number.isInteger(requestedStage) && requestedStage >= 0 && requestedStage < stations.length) jump(requestedStage);
  stages.value = getStage();
  stages.addEventListener('change', () => jump(Number(stages.value)));
  speeds.addEventListener('change', () => setSpeed(Number(speeds.value)));
  panel.querySelector('[name=next]').addEventListener('click', () => advanceOne());
  panel.querySelector('[name=card]').addEventListener('click', () => jump(5));
  new MutationObserver(() => { stages.value = getStage(); }).observe(progress, { attributes: true, subtree: true, attributeFilter: ['aria-current'] });
  app.append(panel);
}
