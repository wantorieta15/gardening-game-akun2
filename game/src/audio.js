// Kebun Teras Senja — audio.js
// All sound is synthesized with WebAudio: no audio files, no network.
// Each effect is a tiny oscillator / noise recipe; a gentle pentatonic pad
// loops quietly behind the game once the player first interacts.
export function createAudio() {
  const audio = { ctx: null, muted: false, padNodes: null };
  audio.ensure = function ensure() {
    if (!audio.ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      audio.ctx = new Ctor();
    }
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
  };
  function tone(freq, dur, type, vol, when) {
    if (!audio.ctx || audio.muted) return;
    const t0 = audio.ctx.currentTime + (when || 0);
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(audio.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }
  function noise(dur, vol, freq) {
    if (!audio.ctx || audio.muted) return;
    const t0 = audio.ctx.currentTime;
    const len = Math.floor(audio.ctx.sampleRate * dur);
    const buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (i / len) * 2 - 1;
    const src = audio.ctx.createBufferSource();
    src.buffer = buf;
    const filter = audio.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = audio.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.ctx.destination);
    src.start(t0);
  }
  audio.play = function play(kind) {
    if (!audio.ctx || audio.muted) return;
    if (kind === 'plant') { tone(320, 0.12, 'triangle', 0.18); tone(480, 0.14, 'triangle', 0.12, 0.06); }
    if (kind === 'water') noise(0.35, 0.12, 900);
    if (kind === 'harvest') { tone(523, 0.12, 'sine', 0.2); tone(659, 0.12, 'sine', 0.2, 0.07); tone(784, 0.2, 'sine', 0.2, 0.14); }
    if (kind === 'pest') { tone(180, 0.18, 'square', 0.1); tone(140, 0.2, 'square', 0.1, 0.1); }
    if (kind === 'day') { tone(392, 0.15, 'sine', 0.15); tone(523, 0.15, 'sine', 0.15, 0.1); tone(659, 0.25, 'sine', 0.15, 0.2); }
    if (kind === 'level') { tone(523, 0.12, 'triangle', 0.18); tone(659, 0.12, 'triangle', 0.18, 0.08); tone(784, 0.12, 'triangle', 0.18, 0.16); tone(1047, 0.25, 'triangle', 0.2, 0.24); }
    if (kind === 'error') tone(160, 0.15, 'sawtooth', 0.08);
    if (kind === 'over') { tone(392, 0.3, 'sine', 0.18); tone(330, 0.3, 'sine', 0.18, 0.25); tone(262, 0.5, 'sine', 0.18, 0.5); }
  };
  audio.startPad = function startPad() {
    if (!audio.ctx || audio.muted || audio.padNodes) return;
    const notes = [262, 330, 392, 494];
    const gains = [];
    for (let i = 0; i < notes.length; i += 1) {
      const osc = audio.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = notes[i];
      const gain = audio.ctx.createGain();
      gain.gain.value = 0.015;
      osc.connect(gain);
      gain.connect(audio.ctx.destination);
      osc.start();
      gains.push({ osc, gain });
    }
    audio.padNodes = gains;
  };
  audio.toggleMute = function toggleMute() {
    audio.muted = !audio.muted;
    if (audio.padNodes) {
      for (let i = 0; i < audio.padNodes.length; i += 1) {
        audio.padNodes[i].gain.gain.value = audio.muted ? 0 : 0.015;
      }
    }
    return audio.muted;
  };
  return audio;
}
