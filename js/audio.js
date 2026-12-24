export class AudioSystem {
  constructor() {
    this.context = null;
    this.master = null;
    this.ambienceGain = null;
    this.engineGain = null;
    this.engineOscillator = null;
    this.enabled = false;
    this.paused = false;
  }

  async toggle() {
    if (!this.context && !this.createContext()) return false;
    if (this.enabled) {
      this.enabled = false;
      this.master.gain.setTargetAtTime(0, this.context.currentTime, 0.12);
      return false;
    }

    try {
      await this.context.resume();
    } catch {
      this.enabled = false;
      this.master.gain.setTargetAtTime(0, this.context.currentTime, 0.12);
      return false;
    }

    this.enabled = true;
    this.master.gain.setTargetAtTime(0.45, this.context.currentTime, 0.12);
    return this.enabled;
  }

  createContext() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return false;

    this.context = new Context();
    this.master = this.context.createGain();
    this.master.gain.value = 0;
    this.master.connect(this.context.destination);

    const ambienceOscillator = this.context.createOscillator();
    const ambienceFilter = this.context.createBiquadFilter();
    this.ambienceGain = this.context.createGain();
    ambienceOscillator.type = 'sine';
    ambienceOscillator.frequency.value = 47;
    ambienceFilter.type = 'lowpass';
    ambienceFilter.frequency.value = 105;
    this.ambienceGain.gain.value = 0.075;
    ambienceOscillator.connect(ambienceFilter);
    ambienceFilter.connect(this.ambienceGain);
    this.ambienceGain.connect(this.master);
    ambienceOscillator.start();

    this.engineOscillator = this.context.createOscillator();
    const engineFilter = this.context.createBiquadFilter();
    this.engineGain = this.context.createGain();
    this.engineOscillator.type = 'triangle';
    this.engineOscillator.frequency.value = 48;
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 190;
    this.engineGain.gain.value = 0;
    this.engineOscillator.connect(engineFilter);
    engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.master);
    this.engineOscillator.start();
    return true;
  }

  setEngineSpeed(speed, maxSpeed = 200) {
    if (!this.context || !this.engineOscillator || !this.engineGain) return;
    const normalized = Math.min(1, Math.max(0, speed / maxSpeed));
    this.lastEngineLevel = normalized * 0.13;
    const now = this.context.currentTime;
    this.engineOscillator.frequency.setTargetAtTime(45 + normalized * 68, now, 0.08);
    this.engineGain.gain.setTargetAtTime(this.enabled && !this.paused ? this.lastEngineLevel : 0, now, 0.12);
  }

  setPaused(paused) {
    this.paused = paused;
    if (this.context && this.engineGain) {
      this.engineGain.gain.setTargetAtTime(
        this.enabled && !paused ? this.lastEngineLevel ?? 0 : 0,
        this.context.currentTime,
        0.08
      );
    }
  }

  play(name) {
    if (!this.enabled || this.paused || !this.context) return;
    if (name === 'glass') return this.playNoise();

    const presets = {
      splitter: { notes: [520, 780], duration: 0.18, wave: 'triangle', volume: 0.16 },
      wave: { notes: [180, 270, 405], duration: 0.62, wave: 'sine', volume: 0.12 },
      completion: { notes: [392, 494, 587, 784], duration: 0.8, wave: 'sine', volume: 0.15 },
      failure: { notes: [196, 146], duration: 0.45, wave: 'triangle', volume: 0.14 },
    };
    const preset = presets[name];
    if (!preset) return;
    const now = this.context.currentTime;

    preset.notes.forEach((frequency, index) => {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      const start = now + index * (name === 'completion' ? 0.1 : 0.045);
      oscillator.type = preset.wave;
      oscillator.frequency.setValueAtTime(frequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(60, frequency * 0.72), start + preset.duration);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(preset.volume / preset.notes.length * 2.2, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + preset.duration);
      oscillator.connect(gain);
      gain.connect(this.master);
      oscillator.start(start);
      oscillator.stop(start + preset.duration + 0.03);
    });
  }

  playNoise() {
    const length = Math.floor(this.context.sampleRate * 0.28);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) {
      samples[index] = (Math.random() * 2 - 1) * (1 - index / length);
    }

    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    filter.type = 'highpass';
    filter.frequency.value = 900;
    gain.gain.setValueAtTime(0.13, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.context.currentTime + 0.28);
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start();
  }
}