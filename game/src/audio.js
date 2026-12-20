// Procedural WebAudio: engine hum tied to throttle, wind, ring chime, splash, thud.
// Everything is synthesized; the game ships no audio files and needs no network.
export function createAudio() {
  let ctx = null, engine = null, engineGain = null, windGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    engine = ctx.createOscillator();
    engine.type = "sawtooth";
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();
    const noise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer; noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass"; band.frequency.value = 900; band.Q.value = 0.6;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    noise.connect(band).connect(windGain).connect(ctx.destination);
    noise.start();
    return true;
  }
  function tone(freq, dur, type = "sine", gain = 0.16, slide = 0) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type; osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), now + dur);
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(now); osc.stop(now + dur + 0.02);
  }
  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
    get muted() { return muted; },
    update(throttle, speed, flying) {
      if (!ctx) return;
      const target = muted || !flying ? 0 : 0.018 + throttle * 0.05;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      engine.frequency.setTargetAtTime(52 + throttle * 88, ctx.currentTime, 0.1);
      windGain.gain.setTargetAtTime(muted ? 0 : Math.min(0.09, speed / 2400), ctx.currentTime, 0.2);
    },
    ring() { tone(880, 0.28, "sine", 0.18); tone(1318, 0.4, "sine", 0.12); },
    crate() { tone(523, 0.16, "triangle", 0.2); tone(784, 0.3, "triangle", 0.16); },
    splash() { tone(220, 0.5, "sine", 0.2, -150); },
    thud() { tone(82, 0.42, "sine", 0.3, -38); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.42, "triangle", 0.18), i * 130)); },
    warning() { tone(1180, 0.12, "square", 0.05); },
  };
}
