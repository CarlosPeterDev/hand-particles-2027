const COMMONS_TRACK_URL =
  'https://commons.wikimedia.org/wiki/Special:FilePath/We_Wish_you_a_Merry_Christmas_(Kevin_MacLeod_)_(ISRC_USUAN1100369).oga';

const NOTE_FREQ = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
};

const HOLIDAY_MELODY = [
  ['D4', 1], ['G4', 1], ['G4', 0.5], ['A4', 0.5], ['G4', 0.5], ['Fs4', 0.5], ['E4', 1], ['E4', 1],
  ['E4', 1], ['A4', 1], ['A4', 0.5], ['B4', 0.5], ['A4', 0.5], ['G4', 0.5], ['Fs4', 1], ['D4', 1],
  ['D4', 1], ['B4', 1], ['B4', 0.5], ['C5', 0.5], ['B4', 0.5], ['A4', 0.5], ['G4', 1], ['E4', 1],
  ['D4', 0.5], ['D4', 0.5], ['E4', 1], ['A4', 1], ['Fs4', 1], ['G4', 2],
  ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 3], ['D5', 1],
  ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
  ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2],
];

export class HolidayAudioEngine {
  constructor() {
    this.ctx = null;
    this.analyser = null;
    this.masterGain = null;
    this.freqData = null;
    this.isPlaying = false;
    this.isMuted = false;
    this.volume = 0.55;
    this.mode = 'synth';
    this.stepIndex = 0;
    this.schedulerTimer = null;
    this.audioEl = null;
    this.mediaSource = null;
  }

  ensureContext() {
    if (this.ctx && this.ctx.state === 'closed') {
      this.ctx = null;
      this.audioEl = null;
      this.mediaSource = null;
    }
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.82;
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.volume;
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playBellNote(freq, durationSec) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.18, now);

    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(0.24, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.001, now + Math.max(0.28, durationSec * 1.15));

    osc1.connect(env);
    osc2.connect(osc2Gain);
    osc2Gain.connect(env);
    env.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec * 1.2 + 0.05);
    osc2.stop(now + durationSec * 1.2 + 0.05);
  }

  playSleighShimmer() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.08);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 6200;
    bandpass.Q.value = 3.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    noise.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
  }

  // Try to unlock audio (browsers keep it suspended until they allow sound).
  tryResume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  scheduleNextSynthStep() {
    if (!this.isPlaying || this.mode !== 'synth') return;
    // Wait while the browser still blocks sound, instead of queueing a burst of notes.
    if (this.ctx && this.ctx.state !== 'running') {
      this.tryResume();
      this.schedulerTimer = window.setTimeout(() => this.scheduleNextSynthStep(), 400);
      return;
    }
    const [note, beats] = HOLIDAY_MELODY[this.stepIndex % HOLIDAY_MELODY.length];
    const beatMs = 430;
    const durationMs = beats * beatMs;
    const freq = NOTE_FREQ[note];
    if (freq) {
      this.playBellNote(freq, durationMs / 1000);
      if (this.stepIndex % 2 === 0) this.playSleighShimmer();
    }
    this.stepIndex = (this.stepIndex + 1) % HOLIDAY_MELODY.length;
    this.schedulerTimer = window.setTimeout(() => this.scheduleNextSynthStep(), durationMs);
  }

  async startOrchestral() {
    this.ensureContext();
    if (!this.audioEl) {
      this.audioEl = new Audio(COMMONS_TRACK_URL);
      this.audioEl.crossOrigin = 'anonymous';
      this.audioEl.loop = true;
      this.mediaSource = this.ctx.createMediaElementSource(this.audioEl);
      this.mediaSource.connect(this.masterGain);
    }
    try {
      await this.audioEl.play();
      return true;
    } catch {
      return false;
    }
  }

  async play() {
    this.ensureContext();
    this.stopInternal();
    this.isPlaying = true;

    if (this.mode === 'orchestral') {
      const ok = await this.startOrchestral();
      if (!ok) {
        this.mode = 'synth';
        this.scheduleNextSynthStep();
      }
    } else {
      this.scheduleNextSynthStep();
    }
    return this.mode;
  }

  stopInternal() {
    if (this.schedulerTimer) {
      clearTimeout(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.audioEl) this.audioEl.pause();
  }

  pause() {
    this.isPlaying = false;
    this.stopInternal();
  }

  async setMode(newMode) {
    this.mode = newMode;
    if (this.isPlaying) return this.play();
    return this.mode;
  }

  setVolume(vol) {
    this.volume = Math.min(1, Math.max(0, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.isMuted ? 0 : this.volume,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  setMuted(muted) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  getEnergy() {
    if (!this.analyser || !this.freqData || !this.isPlaying || this.isMuted) {
      return { bass: 0, mid: 0, treble: 0, overall: 0 };
    }
    this.analyser.getByteFrequencyData(this.freqData);
    const len = this.freqData.length;
    let bass = 0, mid = 0, treble = 0;
    for (let i = 0; i < len; i++) {
      const v = this.freqData[i] / 255;
      if (i < len * 0.25) bass += v;
      else if (i < len * 0.65) mid += v;
      else treble += v;
    }
    bass /= Math.max(1, Math.floor(len * 0.25));
    mid /= Math.max(1, Math.floor(len * 0.4));
    treble /= Math.max(1, Math.floor(len * 0.35));
    return { bass, mid, treble, overall: bass * 0.45 + mid * 0.35 + treble * 0.2 };
  }

  dispose() {
    this.pause();
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
  }
}
