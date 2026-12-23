// Use Pluto's unlocked context and mute switch. Short envelopes leave room
// for the next cascade even on small phone speakers.
export function gameAudio(state) {
  function voice(hz, end, seconds, volume, wave = 'sine', delay = 0) {
    const ctx = state.audioContext;
    if (state.soundMuted || ctx?.state !== 'running') return;
    const t = ctx.currentTime + delay,
      osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + seconds);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.01);
  }
  const attacks = [
    () => {
      voice(190, 55, 0.32, 0.034, 'sawtooth');
      voice(340, 92, 0.2, 0.04, 'triangle', 0.06);
    },
    () => {
      voice(104, 45, 0.28, 0.085, 'triangle');
      voice(78, 36, 0.24, 0.065, 'triangle', 0.085);
    },
    () => {
      for (let i = 0; i < 4; i++) voice(310 + i * 95, 610 + i * 130, 0.14, 0.038, 'sine', i * 0.047);
    },
    () => {
      for (let i = 0; i < 4; i++) voice(1200 - i * 120, 160, 0.064, 0.014, 'square', i * 0.046);
    },
    () => {
      for (const hz of [440, 660, 888]) voice(hz, hz * 1.52, 0.38, 0.023, 'sine');
    },
  ];
  return {
    yourTurn() {
      [523, 659, 784, 1047].forEach((hz, i) => {
        voice(hz * 0.97, hz, 0.42, 0.036, 'sine', i * 0.085);
        voice(hz * 2, hz * 2, 0.24, 0.009, 'triangle', i * 0.085);
      });
    },
    attack(element, stage, path) {
      const hz = {
        spiral: 330,
        orbit: 494,
        wave: 294,
        fork: 587,
        leap: 440,
        column: 196,
        bloom: 659,
        guard: 220,
        siphon: 392,
        pinch: 247,
      }[path];
      voice(hz, path === 'siphon' ? hz / 3 : hz * 1.5, 0.24, 0.035, 'triangle');
      if (stage) {
        voice(hz / 2, hz, 0.34, 0.052, 'triangle', 0.04);
        voice(hz * 1.5, hz * 2, 0.21, 0.023, 'sine', 0.13);
      }
      attacks[element]();
    },
    impact(strong, stage) {
      if (stage) voice(98, 36, 0.36, 0.085, 'sine');
      voice(strong ? 170 : 130, 42, strong ? 0.3 : 0.18, strong ? 0.105 : 0.065, 'triangle');
      voice(650, 120, 0.075, 0.025);
    },
    match(level) {
      const hz = [523, 587, 659, 784, 880, 1047, 1175, 1319][Math.min(7, level - 1)];
      voice(hz * 0.9, hz, 0.16, 0.044, 'triangle');
      voice(hz * 1.5, hz * 1.5, 0.18, 0.026, 'sine', 0.045);
      if (level > 1) voice(hz * 2, hz * 2, 0.24, 0.025, 'sine', 0.105);
      if (level > 3) voice(hz / 2, hz, 0.24, 0.033, 'triangle', 0.13);
    },
    warning(left) {
      const hz = 520 + (5 - left) * 105;
      voice(hz, hz * 1.15, 0.095, 0.028);
      if (left <= 2) voice(hz * 1.2, hz * 1.35, 0.09, 0.024, 'sine', 0.12);
    },
  };
}
