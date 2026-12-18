import { AUDIO_TRACKS } from 'virtual:audio-tracks';

const NORMAL_CHORDS: number[][] = [
  [146.83, 220.0, 277.18, 329.63, 440.0], // Dmaj9
  [123.47, 185.0, 220.0, 293.66, 369.99], // Bm9
  [98.0, 196.0, 246.94, 293.66, 369.99],  // Gmaj7
  [110.0, 164.81, 220.0, 277.18, 369.99], // A6
];

const PLAYFUL_CHORDS: number[][] = [
  [174.61, 261.63, 329.63, 392.0], // Fmaj7
  [196.0, 293.66, 349.23, 440.0],  // Gm7/G9sus
  [146.83, 220.0, 261.63, 329.63], // Dm7
  [130.81, 196.0, 246.94, 329.63], // Cmaj7
];

class ObviaAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bedGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private activeTrackEl: HTMLAudioElement | null = null;
  private activeMediaSource: MediaElementAudioSourceNode | null = null;
  private schedulerTimer: number | null = null;
  private chordStep = 0;
  private mode: 'default' | 'playful' = 'default';
  private muted = false;
  private ducked = false;
  private started = false;
  private noiseBuffer: AudioBuffer | null = null;
  private warmNoiseBuffer: AudioBuffer | null = null;
  private purrSession: {
    gain: GainNode;
    nodes: AudioNode[];
    stoppables: AudioScheduledSourceNode[];
  } | null = null;

  public async start(initialMuted: boolean): Promise<void> {
    this.muted = initialMuted;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = initialMuted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);

      this.bedGain = this.ctx.createGain();
      this.bedGain.gain.value = 0;
      this.bedGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.72;
      this.sfxGain.connect(this.masterGain);

      this.setupWarmDelayAndFilter();
      this.noiseBuffer = this.createNoiseBuffer();
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    if (!this.started) {
      this.started = true;
      await this.startMusicBed(false);
    }

    this.rampBedGain(this.ducked ? 0.22 : 0.38, 2.0);
  }

  private setupWarmDelayAndFilter() {
    if (!this.ctx || !this.bedGain) return;
    this.filterNode = this.ctx.createBiquadFilter();
    this.filterNode.type = 'lowpass';
    this.filterNode.frequency.value = 520;
    this.filterNode.Q.value = 0.7;

    // Slow breathing LFO on filter cutoff
    const lfo = this.ctx.createOscillator();
    const lfoDepth = this.ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.065;
    lfoDepth.gain.value = 170;
    lfo.connect(lfoDepth);
    lfoDepth.connect(this.filterNode.frequency);
    lfo.start();

    // Gentle spacious delay network
    const delay = this.ctx.createDelay(1.0);
    delay.delayTime.value = 0.42;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.28;
    const damp = this.ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 900;

    this.filterNode.connect(this.bedGain);
    this.filterNode.connect(delay);
    delay.connect(damp);
    damp.connect(feedback);
    feedback.connect(delay);
    damp.connect(this.bedGain);
  }

  private createNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    const length = this.ctx.sampleRate * 0.6;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private getWarmNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.warmNoiseBuffer) return this.warmNoiseBuffer;
    const length = Math.floor(this.ctx.sampleRate * 2.2);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Smooth pink-brown filtered noise so looping breath texture has zero clicks
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.045 * white) / 1.045;
      data[i] = last * 2.2;
    }
    // Crossfade end into start for seamless loop
    const fadeLen = Math.min(2048, Math.floor(length * 0.08));
    for (let i = 0; i < fadeLen; i += 1) {
      const w = i / fadeLen;
      data[i] = data[i] * w + data[length - fadeLen + i] * (1 - w);
    }
    this.warmNoiseBuffer = buffer;
    return buffer;
  }

  private async startMusicBed(isPlayful: boolean): Promise<void> {
    if (!this.ctx || !this.bedGain) return;
    this.mode = isPlayful ? 'playful' : 'default';

    const wantFile = isPlayful && AUDIO_TRACKS.hasSpecial
      ? '/audio/yash.mp3'
      : AUDIO_TRACKS.hasBed
      ? '/audio/bed.mp3'
      : null;

    if (wantFile) {
      try {
        this.stopGenerativeScheduler();
        if (this.activeTrackEl) {
          this.activeTrackEl.pause();
          this.activeTrackEl.src = '';
        }
        const audio = new Audio(wantFile);
        audio.loop = true;
        audio.crossOrigin = 'anonymous';
        this.activeTrackEl = audio;
        this.activeMediaSource = this.ctx.createMediaElementSource(audio);
        this.activeMediaSource.connect(this.bedGain);
        await audio.play();
        return;
      } catch {
        // Fall through smoothly to generative ambient score
      }
    }

    this.startGenerativeScheduler();
  }

  private startGenerativeScheduler() {
    this.stopGenerativeScheduler();
    this.triggerChord();
    const intervalMs = this.mode === 'playful' ? 2400 : 3600;
    this.schedulerTimer = window.setInterval(() => {
      if (this.ctx && this.ctx.state === 'running') {
        this.triggerChord();
      }
    }, intervalMs);
  }

  private stopGenerativeScheduler() {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private triggerChord() {
    if (!this.ctx || !this.filterNode) return;
    const now = this.ctx.currentTime;
    const chords = this.mode === 'playful' ? PLAYFUL_CHORDS : NORMAL_CHORDS;
    const chord = chords[this.chordStep % chords.length];
    const duration = this.mode === 'playful' ? 2.65 : 3.9;
    this.chordStep += 1;

    chord.forEach((freq, idx) => {
      if (!this.ctx || !this.filterNode) return;
      const oscA = this.ctx.createOscillator();
      const oscB = this.ctx.createOscillator();
      const voiceGain = this.ctx.createGain();
      const panner = this.ctx.createStereoPanner();

      oscA.type = this.mode === 'playful' && idx >= 2 ? 'sine' : 'triangle';
      oscB.type = 'sine';
      oscA.frequency.setValueAtTime(freq, now);
      oscB.frequency.setValueAtTime(freq, now);
      oscA.detune.setValueAtTime(-6 + idx * 1.5, now);
      oscB.detune.setValueAtTime(6 - idx * 1.2, now);

      panner.pan.setValueAtTime(((idx / (chord.length - 1)) - 0.5) * 0.55, now);

      const peak = idx === 0 ? 0.085 : 0.055;
      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.linearRampToValueAtTime(peak, now + (this.mode === 'playful' ? 0.24 : 0.85));
      voiceGain.gain.exponentialRampToValueAtTime(peak * 0.65, now + duration * 0.65);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      oscA.connect(voiceGain);
      oscB.connect(voiceGain);
      voiceGain.connect(panner);
      panner.connect(this.filterNode);

      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + duration + 0.05);
      oscB.stop(now + duration + 0.05);
    });

    // Very soft sub pulse
    const pulseOsc = this.ctx.createOscillator();
    const pulseGain = this.ctx.createGain();
    pulseOsc.type = 'sine';
    pulseOsc.frequency.setValueAtTime(chord[0] * 0.5, now);
    pulseGain.gain.setValueAtTime(0.0001, now);
    pulseGain.gain.linearRampToValueAtTime(0.06, now + 0.08);
    pulseGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
    pulseOsc.connect(pulseGain);
    pulseGain.connect(this.filterNode);
    pulseOsc.start(now);
    pulseOsc.stop(now + 1.15);

    // Optional playful gentle top pluck for Yash's special theme
    if (this.mode === 'playful') {
      const topNote = chord[chord.length - 1] * 2;
      const pluck = this.ctx.createOscillator();
      const pluckGain = this.ctx.createGain();
      pluck.type = 'triangle';
      pluck.frequency.setValueAtTime(topNote, now + 0.35);
      pluckGain.gain.setValueAtTime(0.0001, now + 0.35);
      pluckGain.gain.linearRampToValueAtTime(0.028, now + 0.37);
      pluckGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
      pluck.connect(pluckGain);
      pluckGain.connect(this.filterNode);
      pluck.start(now + 0.35);
      pluck.stop(now + 1.1);
    }
  }

  public async setMode(mode: 'default' | 'playful') {
    if (this.mode === mode || !this.started) {
      this.mode = mode;
      return;
    }
    this.rampBedGain(0.02, 0.45);
    window.setTimeout(async () => {
      await this.startMusicBed(mode === 'playful');
      this.rampBedGain(this.ducked ? 0.22 : 0.38, 0.9);
    }, 460);
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(muted ? 0 : 1, now + 0.22);
  }

  public setDucked(ducked: boolean) {
    this.ducked = ducked;
    if (!this.started) return;
    this.rampBedGain(ducked ? 0.22 : 0.38, 0.75);
  }

  public async handleVisibilityChange(hidden: boolean) {
    if (!this.ctx || !this.started) return;
    if (hidden) {
      if (this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(0, now + 0.16);
      }
      window.setTimeout(() => {
        if (document.visibilityState === 'hidden' && this.ctx?.state === 'running') {
          void this.ctx.suspend();
          this.activeTrackEl?.pause();
        }
      }, 180);
    } else {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      if (this.activeTrackEl && !this.muted) {
        void this.activeTrackEl.play().catch(() => undefined);
      }
      if (this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(0, now);
        this.masterGain.gain.linearRampToValueAtTime(this.muted ? 0 : 1, now + 0.45);
      }
    }
  }

  private rampBedGain(target: number, durationSec: number) {
    if (!this.ctx || !this.bedGain) return;
    const now = this.ctx.currentTime;
    this.bedGain.gain.cancelScheduledValues(now);
    this.bedGain.gain.setValueAtTime(this.bedGain.gain.value, now);
    this.bedGain.gain.linearRampToValueAtTime(target, now + durationSec);
  }

  public playTick(pitchOffset = 0) {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1420 + pitchOffset * 48, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.025);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.036);
  }

  public playWhoosh(direction: 1 | -1) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.4;
    if (direction === 1) {
      filter.frequency.setValueAtTime(340, now);
      filter.frequency.exponentialRampToValueAtTime(1250, now + 0.16);
    } else {
      filter.frequency.setValueAtTime(1150, now);
      filter.frequency.exponentialRampToValueAtTime(360, now + 0.16);
    }

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.2);
  }

  public playVaultClunk() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Low mechanical bolt thump
    const thud = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(125, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.24);
    thudGain.gain.setValueAtTime(0.28, now);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    thud.connect(thudGain);
    thudGain.connect(this.sfxGain);
    thud.start(now);
    thud.stop(now + 0.36);

    // Metallic latch click
    [390, 740].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const ring = this.ctx.createOscillator();
      const ringGain = this.ctx.createGain();
      ring.type = 'sine';
      ring.frequency.setValueAtTime(freq, now + 0.04);
      ringGain.gain.setValueAtTime(0.09 / (i + 1), now + 0.04);
      ringGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      ring.connect(ringGain);
      ringGain.connect(this.sfxGain);
      ring.start(now + 0.04);
      ring.stop(now + 0.44);
    });
  }

  public playChime(soft = false) {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const base = soft ? 783.99 : 659.25; // G5 or E5
    const ratios = [1, 2.0, 3.01];
    const peak = soft ? 0.075 : 0.14;

    ratios.forEach((ratio, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * ratio, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak / (idx * 1.7 + 1), now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (soft ? 0.9 : 1.75));
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + (soft ? 0.95 : 1.8));
    });
  }

  public playMagneticClick() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Sharp metallic snap transient
    const click = this.ctx.createOscillator();
    const clickGain = this.ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(2150, now);
    click.frequency.exponentialRampToValueAtTime(560, now + 0.028);
    clickGain.gain.setValueAtTime(0.16, now);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    click.connect(clickGain);
    clickGain.connect(this.sfxGain);
    click.start(now);
    click.stop(now + 0.05);

    // Subtle metallic body ring
    const ring = this.ctx.createOscillator();
    const ringGain = this.ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(1046.5, now + 0.008);
    ringGain.gain.setValueAtTime(0.06, now + 0.008);
    ringGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    ring.connect(ringGain);
    ringGain.connect(this.sfxGain);
    ring.start(now + 0.008);
    ring.stop(now + 0.42);
  }

  public playBounceThump() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Hollow leather basketball thump
    const thump = this.ctx.createOscillator();
    const thumpGain = this.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(155, now);
    thump.frequency.exponentialRampToValueAtTime(58, now + 0.14);
    thumpGain.gain.setValueAtTime(0.28, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    thump.connect(thumpGain);
    thumpGain.connect(this.sfxGain);
    thump.start(now);
    thump.stop(now + 0.24);

    // Light hardwood slap transient
    if (this.noiseBuffer) {
      const slap = this.ctx.createBufferSource();
      slap.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(820, now);
      bp.Q.value = 1.6;
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.09, now);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      slap.connect(bp);
      bp.connect(sg);
      sg.connect(this.sfxGain);
      slap.start(now);
      slap.stop(now + 0.055);
    }
  }

  public playCanClink() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Dual-partial crisp aluminum can clink
    const partials = [
      { freq: 2940, gain: 0.13, decay: 0.18 },
      { freq: 4480, gain: 0.08, decay: 0.14 },
      { freq: 1620, gain: 0.05, decay: 0.22 },
    ];
    for (const p of partials) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(p.gain, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + p.decay + 0.02);
    }
  }

  public playPunchHit(step = 0) {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Small, tight punchy thump + crisp percussive tap for rapid comedic cuts
    const thump = this.ctx.createOscillator();
    const thumpGain = this.ctx.createGain();
    thump.type = 'triangle';
    const baseFreq = 185 + step * 16;
    thump.frequency.setValueAtTime(baseFreq, now);
    thump.frequency.exponentialRampToValueAtTime(64, now + 0.068);
    thumpGain.gain.setValueAtTime(0.0001, now);
    thumpGain.gain.linearRampToValueAtTime(0.15, now + 0.004);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.082);
    thump.connect(thumpGain);
    thumpGain.connect(this.sfxGain);
    thump.start(now);
    thump.stop(now + 0.09);

    const tap = this.ctx.createOscillator();
    const tapGain = this.ctx.createGain();
    tap.type = 'sine';
    tap.frequency.setValueAtTime(760 + step * 68, now);
    tap.frequency.exponentialRampToValueAtTime(320, now + 0.026);
    tapGain.gain.setValueAtTime(0.085, now);
    tapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
    tap.connect(tapGain);
    tapGain.connect(this.sfxGain);
    tap.start(now);
    tap.stop(now + 0.042);

    if (this.noiseBuffer) {
      const snap = this.ctx.createBufferSource();
      snap.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1350, now);
      bp.Q.value = 1.8;
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.036, now);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
      snap.connect(bp);
      bp.connect(sg);
      sg.connect(this.sfxGain);
      snap.start(now);
      snap.stop(now + 0.028);
    }
  }

  public startPurr() {
    if (!this.ctx || !this.masterGain) return;
    this.stopPurrImmediate();

    const now = this.ctx.currentTime;
    const purrGain = this.ctx.createGain();
    purrGain.gain.setValueAtTime(0.0001, now);
    purrGain.gain.linearRampToValueAtTime(0.068, now + 1.15);
    purrGain.connect(this.masterGain);

    // Slow cat breathing envelope (~2.6s inhale/exhale cycle)
    const breathVca = this.ctx.createGain();
    breathVca.gain.value = 0.72;
    const breathLfo = this.ctx.createOscillator();
    const breathDepth = this.ctx.createGain();
    breathLfo.type = 'sine';
    breathLfo.frequency.value = 0.38;
    breathDepth.gain.value = 0.28;
    breathLfo.connect(breathDepth);
    breathDepth.connect(breathVca.gain);

    // Authentic ~25.5 Hz purr cadence
    const flutterVca = this.ctx.createGain();
    flutterVca.gain.value = 0.56;
    const flutterLfo = this.ctx.createOscillator();
    const flutterDepth = this.ctx.createGain();
    flutterLfo.type = 'sine';
    flutterLfo.frequency.value = 25.5;
    flutterDepth.gain.value = 0.4;
    flutterLfo.connect(flutterDepth);
    flutterDepth.connect(flutterVca.gain);

    // Warm chest resonance lowpass filter modulated softly by breathing
    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 195;
    lowpass.Q.value = 1.1;
    const filterBreathDepth = this.ctx.createGain();
    filterBreathDepth.gain.value = 55;
    breathLfo.connect(filterBreathDepth);
    filterBreathDepth.connect(lowpass.frequency);

    // Chest tone harmonics
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.value = 25.5;
    subGain.gain.value = 0.26;
    subOsc.connect(subGain);
    subGain.connect(lowpass);

    const chestOsc = this.ctx.createOscillator();
    const chestGain = this.ctx.createGain();
    chestOsc.type = 'triangle';
    chestOsc.frequency.value = 51;
    chestGain.gain.value = 0.38;
    chestOsc.connect(chestGain);
    chestGain.connect(lowpass);

    const harmOsc = this.ctx.createOscillator();
    const harmGain = this.ctx.createGain();
    harmOsc.type = 'sine';
    harmOsc.frequency.value = 102;
    harmGain.gain.value = 0.14;
    harmOsc.connect(harmGain);
    harmGain.connect(lowpass);

    lowpass.connect(flutterVca);
    flutterVca.connect(breathVca);
    breathVca.connect(purrGain);

    const nodes: AudioNode[] = [
      purrGain,
      breathVca,
      breathLfo,
      breathDepth,
      flutterVca,
      flutterLfo,
      flutterDepth,
      lowpass,
      filterBreathDepth,
      subOsc,
      subGain,
      chestOsc,
      chestGain,
      harmOsc,
      harmGain,
    ];
    const stoppables: AudioScheduledSourceNode[] = [
      breathLfo,
      flutterLfo,
      subOsc,
      chestOsc,
      harmOsc,
    ];

    // Soft furry breath air layer
    const warmBuf = this.getWarmNoiseBuffer();
    if (warmBuf) {
      const airSrc = this.ctx.createBufferSource();
      airSrc.buffer = warmBuf;
      airSrc.loop = true;
      const airBp = this.ctx.createBiquadFilter();
      airBp.type = 'bandpass';
      airBp.frequency.value = 275;
      airBp.Q.value = 1.4;
      const airGain = this.ctx.createGain();
      airGain.gain.value = 0.18;
      airSrc.connect(airBp);
      airBp.connect(airGain);
      airGain.connect(flutterVca);
      nodes.push(airSrc, airBp, airGain);
      stoppables.push(airSrc);
    }

    stoppables.forEach((src) => src.start(now));
    this.purrSession = { gain: purrGain, nodes, stoppables };
  }

  public stopPurr() {
    if (!this.purrSession || !this.ctx) return;
    const session = this.purrSession;
    this.purrSession = null;

    const now = this.ctx.currentTime;
    session.gain.gain.cancelScheduledValues(now);
    session.gain.gain.setValueAtTime(Math.max(0.0001, session.gain.gain.value), now);
    session.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    window.setTimeout(() => {
      for (const s of session.stoppables) {
        try {
          s.stop();
        } catch {
          // already stopped
        }
      }
      for (const n of session.nodes) {
        try {
          n.disconnect();
        } catch {
          // already disconnected
        }
      }
    }, 460);
  }

  private stopPurrImmediate() {
    if (!this.purrSession) return;
    const session = this.purrSession;
    this.purrSession = null;
    for (const s of session.stoppables) {
      try {
        s.stop();
      } catch {
        // ignore
      }
    }
    for (const n of session.nodes) {
      try {
        n.disconnect();
      } catch {
        // ignore
      }
    }
  }
}

export const audioEngine = new ObviaAudioEngine();
