/**
 * Cereall – syntetyczne dźwięki (Web Audio API, bez plików).
 * Wszystko jest generowane z szumu i oscylatorów: chrupanie, mleko, łyżka, TV.
 */

type AmbientMode = 'morning' | 'night';

interface Levels {
  sfxVolume: number;
  ambientVolume: number;
  muted: boolean;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

class SfxEngine {
  private ctx: AudioContext | null = null;
  private sfxBus: GainNode | null = null;
  private ambBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private levels: Levels = { sfxVolume: 0.7, ambientVolume: 0.25, muted: false };
  private ambientMode: AmbientMode = 'morning';
  private ambientNodes: AudioNode[] = [];
  private ambientTimer: number | null = null;
  private lastHover = 0;

  get ready() {
    return !!this.ctx && this.ctx.state === 'running';
  }

  /** Musi być wywołane z gestu użytkownika (klik / tap). */
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.ratio.value = 4;
        comp.connect(this.ctx.destination);
        this.sfxBus = this.ctx.createGain();
        this.ambBus = this.ctx.createGain();
        this.sfxBus.connect(comp);
        this.ambBus.connect(comp);
        this.noise = this.makeNoise();
        this.applyLevels();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      this.syncAmbient();
    } catch {
      /* brak audio – aplikacja działa dalej w ciszy */
    }
  }

  configure(levels: Levels) {
    this.levels = levels;
    this.applyLevels();
    this.syncAmbient();
  }

  setAmbientMode(mode: AmbientMode) {
    if (mode === this.ambientMode) return;
    this.ambientMode = mode;
    this.stopAmbient();
    this.syncAmbient();
  }

  private applyLevels() {
    if (!this.ctx || !this.sfxBus || !this.ambBus) return;
    const t = this.ctx.currentTime;
    const { sfxVolume, ambientVolume, muted } = this.levels;
    this.sfxBus.gain.setTargetAtTime(muted ? 0 : sfxVolume ** 1.6, t, 0.03);
    this.ambBus.gain.setTargetAtTime(muted ? 0 : ambientVolume ** 1.6, t, 0.2);
  }

  private makeNoise() {
    const ctx = this.ctx!;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  // ---------- klocki ----------

  private env(gain: GainNode, t: number, peak: number, attack: number, decay: number) {
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  private noiseBurst(
    t: number,
    opts: { type: BiquadFilterType; freq: number; q?: number; peak: number; attack?: number; decay: number },
    bus: AudioNode | null = this.sfxBus,
  ) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = opts.type;
    f.frequency.value = opts.freq;
    f.Q.value = opts.q ?? 1;
    const g = ctx.createGain();
    this.env(g, t, opts.peak, opts.attack ?? 0.002, opts.decay);
    src.connect(f).connect(g).connect(bus!);
    const dur = (opts.attack ?? 0.002) + opts.decay + 0.05;
    src.start(t, rand(0, 1.5), dur);
  }

  private tone(
    t: number,
    opts: { type?: OscillatorType; freq: number; to?: number; glide?: number; peak: number; attack?: number; decay: number },
    bus: AudioNode | null = this.sfxBus,
  ) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = opts.type ?? 'sine';
    o.frequency.setValueAtTime(opts.freq, t);
    if (opts.to) o.frequency.exponentialRampToValueAtTime(opts.to, t + (opts.glide ?? opts.decay));
    const g = ctx.createGain();
    this.env(g, t, opts.peak, opts.attack ?? 0.004, opts.decay);
    o.connect(g).connect(bus!);
    o.start(t);
    o.stop(t + (opts.attack ?? 0.004) + opts.decay + 0.05);
  }

  private at(delay = 0) {
    return this.ctx!.currentTime + delay;
  }

  // ---------- dźwięki interfejsu ----------

  /** Chrup płatka – podstawowy klik. Za każdym razem trochę inny. */
  crunch(strength = 1, delay = 0) {
    if (!this.ready) return;
    let t = this.at(delay);
    const grains = Math.round(rand(3, 6));
    for (let i = 0; i < grains; i++) {
      this.noiseBurst(t, { type: 'bandpass', freq: rand(1300, 4800), q: rand(0.8, 2.6), peak: rand(0.25, 0.55) * strength, decay: rand(0.012, 0.04) });
      t += rand(0.006, 0.022);
    }
    this.noiseBurst(this.at(delay), { type: 'lowpass', freq: 700, peak: 0.28 * strength, decay: 0.035 });
  }

  /** Cichy szelest przy najechaniu. */
  rustle() {
    if (!this.ready) return;
    const now = performance.now();
    if (now - this.lastHover < 70) return;
    this.lastHover = now;
    this.noiseBurst(this.at(), { type: 'bandpass', freq: rand(3500, 6500), q: 0.7, peak: 0.05, attack: 0.015, decay: 0.07 });
  }

  /** Szelest pudełka + „pop”. */
  pop() {
    if (!this.ready) return;
    this.noiseBurst(this.at(), { type: 'highpass', freq: 2500, peak: 0.12, attack: 0.01, decay: 0.12 });
    this.tone(this.at(0.05), { freq: 950, to: 260, peak: 0.35, decay: 0.09 });
  }

  /** Dzwoneczek łyżki o miskę. */
  clink(delay = 0) {
    if (!this.ready) return;
    const t = this.at(delay);
    const base = rand(2000, 2200);
    [
      [1, 0.22, 0.9],
      [1.51, 0.11, 0.6],
      [2.27, 0.07, 0.4],
      [2.98, 0.04, 0.25],
    ].forEach(([m, g, d]) => this.tone(t, { freq: base * m, peak: g, attack: 0.002, decay: d }));
    this.noiseBurst(t, { type: 'highpass', freq: 5000, peak: 0.12, decay: 0.015 });
  }

  /** Stuk pudełka o półkę. */
  thunk(delay = 0) {
    if (!this.ready) return;
    const t = this.at(delay);
    this.tone(t, { freq: 170, to: 55, peak: 0.55, decay: 0.18, glide: 0.12 });
    this.noiseBurst(t, { type: 'lowpass', freq: 450, peak: 0.3, decay: 0.06 });
  }

  /** Nalewanie mleka – bulgoczący, filtrowany szum + bąbelki. */
  pour(duration = 1.1, delay = 0) {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = this.at(delay);
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 3.5;
    const steps = 24;
    const curve = new Float32Array(steps);
    for (let i = 0; i < steps; i++) curve[i] = rand(450, 1300) - i * 12;
    f.frequency.setValueCurveAtTime(curve, t, duration);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.12);
    g.gain.setValueAtTime(0.35, t + duration - 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(f).connect(g).connect(this.sfxBus!);
    src.start(t, rand(0, 1));
    src.stop(t + duration + 0.05);
    const bubbles = Math.round(duration * 16);
    for (let i = 0; i < bubbles; i++) {
      const bt = delay + rand(0.05, duration - 0.1);
      const fr = rand(260, 720);
      this.tone(this.at(bt), { freq: fr, to: fr * rand(1.4, 2.1), peak: rand(0.05, 0.14), decay: rand(0.03, 0.06) });
    }
  }

  /** Włączenie starego TV: pstryk, pisk kineskopu, szum, buczenie. */
  tvOn(delay = 0) {
    if (!this.ready) return;
    const t = this.at(delay);
    this.noiseBurst(t, { type: 'highpass', freq: 1200, peak: 0.5, decay: 0.012 });
    this.tone(t, { freq: 120, to: 50, peak: 0.45, decay: 0.2 });
    this.tone(t + 0.03, { freq: 11800, peak: 0.018, attack: 0.05, decay: 1.4 });
    this.noiseBurst(t + 0.04, { type: 'bandpass', freq: 3200, q: 0.4, peak: 0.22, attack: 0.02, decay: 0.45 });
    this.tone(t + 0.05, { type: 'sawtooth', freq: 60, peak: 0.05, attack: 0.15, decay: 0.8 });
  }

  /** Projektor: klak przełącznika, rozpędzający się silnik i terkot taśmy. */
  projector(duration = 1.6, delay = 0) {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = this.at(delay);
    // przełącznik
    this.noiseBurst(t, { type: 'highpass', freq: 1800, peak: 0.45, decay: 0.014 });
    this.tone(t, { freq: 210, to: 70, peak: 0.4, decay: 0.12 });
    // silnik
    const motor = ctx.createOscillator();
    motor.type = 'sawtooth';
    motor.frequency.setValueAtTime(40, t);
    motor.frequency.exponentialRampToValueAtTime(96, t + duration * 0.6);
    const mf = ctx.createBiquadFilter();
    mf.type = 'lowpass';
    mf.frequency.value = 380;
    const mg = ctx.createGain();
    mg.gain.setValueAtTime(0.0001, t);
    mg.gain.exponentialRampToValueAtTime(0.09, t + 0.3);
    mg.gain.setValueAtTime(0.09, t + duration - 0.3);
    mg.gain.exponentialRampToValueAtTime(0.0001, t + duration + 0.4);
    motor.connect(mf).connect(mg).connect(this.sfxBus!);
    motor.start(t);
    motor.stop(t + duration + 0.5);
    // terkot taśmy – coraz szybszy
    let tt = 0.08;
    let gap = 0.09;
    while (tt < duration + 0.3) {
      const fade = tt > duration ? 1 - (tt - duration) / 0.3 : Math.min(1, tt / 0.5);
      this.noiseBurst(this.at(delay + tt), { type: 'bandpass', freq: rand(2200, 3400), q: 2.5, peak: 0.16 * fade + 0.01, decay: 0.012 });
      tt += gap * rand(0.9, 1.1);
      gap = Math.max(0.042, gap * 0.95);
    }
  }

  /** Krótki szum zmiany kanału. */
  static(duration = 0.25, delay = 0) {
    if (!this.ready) return;
    this.noiseBurst(this.at(delay), { type: 'bandpass', freq: 2800, q: 0.35, peak: 0.22, attack: 0.01, decay: duration });
  }

  /** „Ding” wyniku. */
  ding(delay = 0) {
    if (!this.ready) return;
    const t = this.at(delay);
    [
      [1318.5, 0.25, 1.3],
      [2637, 0.1, 0.9],
      [3955.5, 0.05, 0.5],
    ].forEach(([f, g, d]) => this.tone(t, { freq: f, peak: g, attack: 0.003, decay: d }));
  }

  /** Grzechot sypiących się płatków, przyspieszający. */
  rattle(duration = 1.6, delay = 0) {
    if (!this.ready) return;
    let tt = 0;
    let gap = 0.11;
    while (tt < duration) {
      this.noiseBurst(this.at(delay + tt), { type: 'bandpass', freq: rand(1500, 5000), q: rand(1, 3), peak: rand(0.15, 0.35), decay: rand(0.015, 0.035) });
      tt += gap * rand(0.6, 1.3);
      gap = Math.max(0.018, gap * 0.94);
    }
  }

  /** Rosnące „blipy” – wysuwanie paska vibe'ów. */
  blips(count = 8) {
    if (!this.ready) return;
    for (let i = 0; i < count; i++) {
      this.tone(this.at(i * 0.035), { type: 'triangle', freq: 520 * 1.122 ** i, peak: 0.12, decay: 0.07 });
    }
  }

  /** Unikalny ton dla vibe'a (pentatonika). */
  vibeTone(index: number) {
    if (!this.ready) return;
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
    const f = 392 * 2 ** (scale[index % scale.length] / 12);
    this.tone(this.at(), { type: 'triangle', freq: f, peak: 0.22, decay: 0.35 });
    this.tone(this.at(0.06), { freq: f * 2, peak: 0.1, decay: 0.3 });
  }

  // ---------- ambient ----------

  private syncAmbient() {
    const want = this.ready && !this.levels.muted && this.levels.ambientVolume > 0.001;
    if (want && this.ambientNodes.length === 0) this.startAmbient();
    if (!want && this.ambientNodes.length > 0) this.stopAmbient();
  }

  private startAmbient() {
    const ctx = this.ctx!;
    const bus = this.ambBus!;
    // buczenie lodówki
    const hum = ctx.createOscillator();
    hum.type = 'sawtooth';
    hum.frequency.value = 50;
    const humF = ctx.createBiquadFilter();
    humF.type = 'lowpass';
    humF.frequency.value = 160;
    const humG = ctx.createGain();
    humG.gain.value = 0.06;
    hum.connect(humF).connect(humG).connect(bus);
    hum.start();
    this.ambientNodes.push(hum, humG);

    if (this.ambientMode === 'night') {
      // cichy szum telewizora
      const n = ctx.createBufferSource();
      n.buffer = this.noise;
      n.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 4200;
      f.Q.value = 0.5;
      const g = ctx.createGain();
      g.gain.value = 0.02;
      n.connect(f).connect(g).connect(bus);
      n.start();
      this.ambientNodes.push(n, g);
    }

    const loop = () => {
      if (!this.ready) return;
      // pojedyncze trzaski taśmy, czasem krótka seria
      const n = Math.random() < 0.3 ? 3 : 1;
      for (let i = 0; i < n; i++) this.noiseBurst(this.at(i * rand(0.04, 0.09)), { type: 'highpass', freq: rand(2500, 5000), peak: rand(0.04, 0.09), decay: 0.01 }, this.ambBus);
      this.ambientTimer = window.setTimeout(loop, rand(900, 4200));
    };
    this.ambientTimer = window.setTimeout(loop, 1200);
  }

  private stopAmbient() {
    if (this.ambientTimer) window.clearTimeout(this.ambientTimer);
    this.ambientTimer = null;
    for (const n of this.ambientNodes) {
      try {
        if (n instanceof AudioScheduledSourceNode) n.stop();
        n.disconnect();
      } catch {
        /* już zatrzymany */
      }
    }
    this.ambientNodes = [];
  }
}

export const sfx = new SfxEngine();
