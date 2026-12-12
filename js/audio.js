const Sound = (() => {
  let ctx = null;
  let master = null;
  let muted = false;

  function start() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    master.gain.value = muted ? 0 : 0.6;
    return true;
  }

  function tone(type, freq, dur, vol, slideTo) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  return {
    start,
    setMuted(value) {
      muted = value;
      if (master) master.gain.value = value ? 0 : 0.6;
    },
    tick(closeness = 0) { tone('square', 1500 - closeness * 700, 0.03, 0.12); },
    thunk() { tone('sine', 140, 0.25, 0.9, 50); tone('triangle', 70, 0.3, 0.6); },
    set() { tone('sine', 110, 0.3, 0.8, 45); tone('square', 600, 0.05, 0.2); },
    rattle() {
      for (let i = 0; i < 7; i++) {
        setTimeout(() => tone('square', 700 + Math.random() * 500, 0.04, 0.15), i * 45);
      }
    },
    open() {
      tone('sine', 90, 0.5, 0.9, 40);
      setTimeout(() => tone('square', 400, 0.08, 0.2), 120);
      setTimeout(() => tone('sine', 220, 0.4, 0.3), 260);
    }
  };
})();
