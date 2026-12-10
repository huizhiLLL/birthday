export const phases = ['intro', 'night', 'lighting', 'lit', 'strength', 'verse', 'thanks', 'age', 'wish', 'card'];
export const litHoldDuration = 2;
const automatic = { intro: [3.4, 'night'], lit: [litHoldDuration, 'strength'], strength: [2.4, 'verse'] };
const nightPhases = ['night', 'lighting'];
const entranceStart = 1.18;
const entranceDuration = 1.18;
const autoLightDelay = 5;
const minimumLightingTime = 4.4;
export const clamp = value => Math.max(0, Math.min(1, value));

export function lighthouseEntrance(nightTime) {
  const progress = clamp((nightTime - entranceStart) / entranceDuration);
  return progress * progress * (3 - 2 * progress);
}

export function createStory() {
  let state;
  let speed = 1;
  let override = null;

  function go(phase) {
    if (!phases.includes(phase)) return false;
    const continuingNight = state?.phase === 'night' && phase === 'lighting';
    const night = nightPhases.includes(phase);
    const light = phase === 'intro' ? 0 : night ? (continuingNight ? state.light : 0.025) : 1;
    state = {
      phase, elapsed: 0, light, pulse: 0,
      nightTime: continuingNight ? state.nightTime : 0,
      goal: light, lastTap: -Infinity,
    };
    override = null;
    return true;
  }

  function tick(seconds, reducedMotion = false) {
    const delta = Math.max(0, Math.min(seconds, 0.1)) * speed;
    state.elapsed += delta;
    state.pulse = Math.max(0, state.pulse - delta * 1.35);
    if (nightPhases.includes(state.phase)) {
      const autoLightStart = autoLightDelay + (reducedMotion ? 0 : entranceStart + entranceDuration);
      const previousAutoTime = Math.max(0, state.nightTime - autoLightStart);
      state.nightTime += delta;
      if (override !== null) return;
      const autoTime = Math.max(0, state.nightTime - autoLightStart);
      state.goal += (autoTime - previousAutoTime) * 0.048;
      const progress = clamp(state.nightTime / minimumLightingTime);
      const ceiling = .69 * progress + .31 * Math.sqrt(progress);
      const target = Math.min(state.goal, 0.025 + ceiling * 0.995, 1.02);
      state.light += (target - state.light) * (1 - Math.exp(-delta * (2.7 + state.pulse * 5.4)));
      if (state.phase === 'night' && autoTime > 0) {
        go('lighting');
        return;
      }
      if (state.light >= 0.998) go('lit');
    } else if (automatic[state.phase] && state.elapsed >= automatic[state.phase][0]) {
      go(automatic[state.phase][1]);
    }
  }

  function tap() {
    if (!nightPhases.includes(state.phase)) return false;
    if (state.nightTime - state.lastTap < 0.19) return false;
    if (state.phase === 'night') go('lighting');
    state.lastTap = state.nightTime;
    state.goal = Math.min(1.04, state.goal + 0.36);
    state.pulse = 1;
    return true;
  }

  function next(to) {
    const allowed = { verse: 'thanks', thanks: 'age', age: 'wish', wish: 'card' };
    return allowed[state.phase] === to && go(to);
  }

  go('intro');
  return {
    get state() { return state; },
    go, tick, tap, next,
    speed(value) { speed = Math.max(0.25, Math.min(4, value)); },
    setLight(value) {
      if (!nightPhases.includes(state.phase)) go('lighting');
      override = value === null ? null : clamp(value);
      state.goal = state.light;
      if (override !== null) state.goal = state.light = override;
    },
  };
}
