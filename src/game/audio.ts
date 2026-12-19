import bundledMusicFiles from 'virtual:music-tracks';
import { GamePhase, LanguageCode, MusicTrackId, MusicZone } from './types';
import {
  createShuffledOrder,
  resolveInitialOrderPos,
  stepShuffledOrder,
} from './musicOrder';

export interface MusicTrackMeta {
  id: MusicTrackId;
  filename: string;
}

export const MUSIC_TRACKS: MusicTrackMeta[] = [
  { id: 'huntress_witch', filename: 'The HuntRESS Witch.ogg' },
  { id: 'white_wolf_march', filename: "The White Wolf's March.ogg" },
  { id: 'witchers_march', filename: "Witcher's March.ogg" },
  { id: 'blood_on_snow', filename: 'Blood on the Snow.ogg' },
  { id: 'silver_and_steel', filename: 'Silver and Steel.ogg' },
];

export interface MusicPlayerSnapshot {
  currentTrackId: MusicTrackId;
  currentIndex: number;
  isPlaying: boolean;
  userPaused: boolean;
  availableCount: number;
  availableIds: MusicTrackId[];
}

const VOICE_LANG_MAP: Record<string, string> = {
  en: 'en-US',
  ru: 'ru-RU',
  uk: 'uk-UA',
  fr: 'fr-FR',
  de: 'de-DE',
  es: 'es-ES',
  pt: 'pt-PT',
  zh: 'zh-CN',
  ar: 'ar-SA',
  ja: 'ja-JP',
  pl: 'pl-PL',
  it: 'it-IT',
  vi: 'vi-VN',
  fa: 'fa-IR',
};

class SlavicAudioEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private muted = false;
  private masterVolume = 1;
  private sfxVolume = 0.78;
  private musicVolume = 0.22;
  private voiceVolume = 0.85;
  private musicZone: MusicZone = 'title';
  private phase: GamePhase = 'title';
  private lastVoiceMs = 0;
  private lastVoiceCue = '';

  // HTML5 Audio Carousel Player state
  private audioEl: HTMLAudioElement | null = null;
  private trackUrls = new Map<MusicTrackId, string>();
  private objectUrls: string[] = [];
  private shuffledOrder: number[] = createShuffledOrder(MUSIC_TRACKS.length);
  private shuffledPos = 0;
  private currentIndex = 0;
  private isPlayingMusic = false;
  private userPausedMusic = false;
  private listeners = new Set<(snap: MusicPlayerSnapshot) => void>();
  private noiseBuffers = new Map<string, AudioBuffer>();
  private sfxLastTriggerMs: Record<string, number> = {};

  private canTriggerSfx(tag: string, minIntervalMs: number): boolean {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.sfxLastTriggerMs[tag] ?? -Infinity;
    if (now - prev < minIntervalMs) return false;
    this.sfxLastTriggerMs[tag] = now;
    return true;
  }

  constructor() {
    if (Array.isArray(bundledMusicFiles)) {
      for (const track of MUSIC_TRACKS) {
        if (bundledMusicFiles.includes(track.filename)) {
          this.trackUrls.set(track.id, `/assets/music/${encodeURIComponent(track.filename)}`);
        }
      }
    }
    this.shuffledPos = resolveInitialOrderPos(
      this.shuffledOrder,
      (idx) => this.trackUrls.size === 0 || this.trackUrls.has(MUSIC_TRACKS[idx].id),
    );
    this.currentIndex = this.shuffledOrder[this.shuffledPos] ?? 0;
    if (typeof window !== 'undefined') {
      const unlockOnce = () => {
        this.unlockAndStartMusic();
        window.removeEventListener('pointerdown', unlockOnce, true);
        window.removeEventListener('keydown', unlockOnce, true);
        window.removeEventListener('touchstart', unlockOnce, true);
      };
      window.addEventListener('pointerdown', unlockOnce, { capture: true, passive: true });
      window.addEventListener('keydown', unlockOnce, { capture: true, passive: true });
      window.addEventListener('touchstart', unlockOnce, { capture: true, passive: true });
    }
  }

  public getMusicState(): MusicPlayerSnapshot {
    const availableIds = MUSIC_TRACKS.filter((t) => this.trackUrls.has(t.id)).map((t) => t.id);
    return {
      currentTrackId: MUSIC_TRACKS[this.currentIndex]?.id ?? 'huntress_witch',
      currentIndex: this.currentIndex,
      isPlaying: this.isPlayingMusic && !this.muted,
      userPaused: this.userPausedMusic,
      availableCount: availableIds.length,
      availableIds,
    };
  }

  public subscribeMusic(cb: (snap: MusicPlayerSnapshot) => void): () => void {
    this.listeners.add(cb);
    cb(this.getMusicState());
    return () => {
      this.listeners.delete(cb);
    };
  }

  private notifyMusic(): void {
    const snap = this.getMusicState();
    this.listeners.forEach((cb) => cb(snap));
  }

  private ensureAudioEl(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.audioEl) {
      const el = new Audio();
      el.preload = 'none';
      el.loop = false;
      el.addEventListener('ended', () => {
        this.nextTrack(true);
      });
      el.addEventListener('play', () => {
        this.isPlayingMusic = true;
        this.notifyMusic();
      });
      el.addEventListener('pause', () => {
        this.isPlayingMusic = false;
        this.notifyMusic();
      });
      el.addEventListener('error', () => {
        this.isPlayingMusic = false;
        this.notifyMusic();
      });
      this.audioEl = el;
    }
    return this.audioEl;
  }

  private playCurrentTrack(): void {
    if (typeof window === 'undefined' || this.muted || this.userPausedMusic) return;
    if (this.trackUrls.size === 0) return;

    // If the selected slot has no loaded URL yet, advance to the next available loaded slot
    let chosenIdx = this.currentIndex;
    if (!this.trackUrls.has(MUSIC_TRACKS[chosenIdx].id)) {
      const firstAvail = MUSIC_TRACKS.findIndex((t) => this.trackUrls.has(t.id));
      if (firstAvail < 0) return;
      chosenIdx = firstAvail;
      this.currentIndex = chosenIdx;
    }

    const track = MUSIC_TRACKS[chosenIdx];
    const url = this.trackUrls.get(track.id);
    if (!url) return;

    const el = this.ensureAudioEl();
    if (!el) return;

    if (el.getAttribute('data-track-id') !== track.id || el.src !== url) {
      el.src = url;
      el.setAttribute('data-track-id', track.id);
      el.currentTime = 0;
    }
    this.syncVolumes();
    el.play().catch(() => {
      // Browser autoplay restriction until user gesture — silent no-op
    });
  }

  public loadLocalMusicFiles(files: FileList | File[]): number {
    if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return 0;
    const arr = Array.from(files);
    let loaded = 0;
    const unmatched: File[] = [];

    for (const file of arr) {
      const lower = file.name.toLowerCase();
      const matched = MUSIC_TRACKS.find(
        (t) => t.filename.toLowerCase() === lower || lower.includes(t.id.replace(/_/g, ' ')),
      );
      const objUrl = URL.createObjectURL(file);
      this.objectUrls.push(objUrl);
      if (matched) {
        this.trackUrls.set(matched.id, objUrl);
        loaded++;
      } else {
        unmatched.push(file);
      }
    }

    // Fill any empty slots cleanly with remaining user-picked audio files
    for (const file of unmatched) {
      const emptySlot = MUSIC_TRACKS.find((t) => !this.trackUrls.has(t.id));
      if (!emptySlot) break;
      const objUrl = URL.createObjectURL(file);
      this.objectUrls.push(objUrl);
      this.trackUrls.set(emptySlot.id, objUrl);
      loaded++;
    }

    if (loaded > 0) {
      if (!this.trackUrls.has(MUSIC_TRACKS[this.currentIndex].id)) {
        this.shuffledOrder = createShuffledOrder(MUSIC_TRACKS.length);
        this.shuffledPos = resolveInitialOrderPos(
          this.shuffledOrder,
          (idx) => this.trackUrls.has(MUSIC_TRACKS[idx].id),
        );
        this.currentIndex = this.shuffledOrder[this.shuffledPos] ?? 0;
      }
      this.userPausedMusic = false;
      this.playCurrentTrack();
    }
    this.notifyMusic();
    return loaded;
  }

  public nextTrack(fromAutoAdvance = false): void {
    const step = stepShuffledOrder(
      this.shuffledOrder,
      this.shuffledPos,
      1,
      this.trackUrls.size > 0,
      (idx) => this.trackUrls.has(MUSIC_TRACKS[idx].id),
      true,
    );
    this.shuffledOrder = step.order;
    this.shuffledPos = step.orderPos;
    this.currentIndex = step.trackIndex;
    if (!fromAutoAdvance) {
      this.userPausedMusic = false;
    }
    this.playCurrentTrack();
    this.notifyMusic();
  }

  public prevTrack(): void {
    const step = stepShuffledOrder(
      this.shuffledOrder,
      this.shuffledPos,
      -1,
      this.trackUrls.size > 0,
      (idx) => this.trackUrls.has(MUSIC_TRACKS[idx].id),
      false,
    );
    this.shuffledOrder = step.order;
    this.shuffledPos = step.orderPos;
    this.currentIndex = step.trackIndex;
    this.userPausedMusic = false;
    this.playCurrentTrack();
    this.notifyMusic();
  }

  public selectTrack(id: MusicTrackId): void {
    const idx = MUSIC_TRACKS.findIndex((t) => t.id === id);
    if (idx < 0) return;
    this.currentIndex = idx;
    const pos = this.shuffledOrder.indexOf(idx);
    if (pos >= 0) {
      this.shuffledPos = pos;
    }
    this.userPausedMusic = false;
    this.playCurrentTrack();
    this.notifyMusic();
  }

  public togglePlayMusic(): void {
    if (this.userPausedMusic || !this.isPlayingMusic) {
      this.userPausedMusic = false;
      this.playCurrentTrack();
    } else {
      this.userPausedMusic = true;
      this.audioEl?.pause();
    }
    this.notifyMusic();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (m && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore in sandboxed browsers
      }
    }
    if (m) {
      this.audioEl?.pause();
    } else if (!this.userPausedMusic) {
      this.playCurrentTrack();
    }
    this.syncVolumes();
    this.notifyMusic();
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public setMasterVolume(v: number): void {
    this.masterVolume = Math.max(0, Math.min(1, v));
    this.syncVolumes();
  }

  public setMusicVolume(v: number): void {
    this.musicVolume = Math.max(0, Math.min(1, v));
    this.syncVolumes();
  }

  public setSfxVolume(v: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    this.syncVolumes();
  }

  public setVoiceVolume(v: number): void {
    this.voiceVolume = Math.max(0, Math.min(1, v));
  }

  public setMusicContext(zone: MusicZone, phase: GamePhase): void {
    this.musicZone = zone;
    this.phase = phase;
    this.syncVolumes();
  }

  public startMusicLoop(): void {
    this.playCurrentTrack();
  }

  public stopMusicLoop(): void {
    this.audioEl?.pause();
  }

  private syncVolumes(): void {
    if (this.audioEl) {
      const pauseScale = this.phase === 'paused' ? 0.45 : 1;
      const zoneScale = this.musicZone === 'title' ? 0.88 : 1;
      this.audioEl.volume = this.muted
        ? 0
        : Math.max(0, Math.min(1, this.musicVolume * this.masterVolume * pauseScale * zoneScale));
    }
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(this.muted ? 0 : this.sfxVolume * this.masterVolume, now, 0.04);
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.connect(this.ctx.destination);
      this.syncVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.syncVolumes();
    return this.ctx;
  }

  private getCachedNoiseBuffer(
    ctx: AudioContext,
    key: string,
    durationSec: number,
    fill: (data: Float32Array, len: number, sampleRate: number) => void,
  ): AudioBuffer {
    const cacheKey = `${key}:${ctx.sampleRate}`;
    const existing = this.noiseBuffers.get(cacheKey);
    if (existing) return existing;
    const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    fill(buf.getChannelData(0), len, ctx.sampleRate);
    this.noiseBuffers.set(cacheKey, buf);
    return buf;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    vol: number,
    dest: AudioNode,
    cutoff = 1400,
    attack = 0.02,
  ): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, now);

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(vol, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.onended = () => {
      osc.disconnect();
      filter.disconnect();
      gain.disconnect();
    };

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private playFreqSweep(
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    sweepDur: number,
    vol: number,
    fadeDur: number,
    stopDur: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + sweepDur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + fadeDur);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + stopDur);
  }

  public unlockAndStartMusic(): void {
    this.ensureContext();
    if (!this.userPausedMusic && !this.isPlayingMusic) {
      this.playCurrentTrack();
    }
  }

  public playMenuHover(): void {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted || !this.sfxGain) return;
    if (!this.canTriggerSfx('hover', 55)) return;
    this.playTone(540, 0.065, 'triangle', 0.032, this.sfxGain, 1600, 0.004);
  }

  public playMenuClick(): void {
    this.playFreqSweep('triangle', 240, 115, 0.09, 0.08, 0.1, 0.11);
  }

  public playOwlBeakClick(): void {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Quiet double keratin beak snap ("clack-clack")
    for (const [offset, pitch] of [
      [0, 1780],
      [0.068, 1460],
    ] as const) {
      const t0 = now + offset;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, t0);
      osc.frequency.exponentialRampToValueAtTime(420, t0 + 0.032);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1450, t0);
      filter.Q.setValueAtTime(3.2, t0);
      gain.gain.setValueAtTime(0.0008, t0);
      gain.gain.linearRampToValueAtTime(0.048, t0 + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.038);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t0);
      osc.stop(t0 + 0.045);
    }
  }

  public playOwlHoot(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    // Deep woodland owl 3-note call ("Huu — hu-huuuu...")
    const syllables = [
      { start: 0.02, dur: 0.3, f0: 440, f1: 392, peak: 0.14 },
      { start: 0.37, dur: 0.17, f0: 458, f1: 424, peak: 0.11 },
      { start: 0.58, dur: 0.48, f0: 422, f1: 318, peak: 0.15 },
    ];

    for (const s of syllables) {
      const t0 = now + s.start;
      const tEnd = t0 + s.dur;
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const vib = ctx.createOscillator();
      const vibGain = ctx.createGain();
      const lpf = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sine';
      sub.type = 'triangle';
      osc.frequency.setValueAtTime(s.f0 * 0.94, t0);
      osc.frequency.exponentialRampToValueAtTime(s.f0, t0 + 0.045);
      osc.frequency.exponentialRampToValueAtTime(s.f1, tEnd);
      sub.frequency.setValueAtTime(s.f0 * 0.5, t0);
      sub.frequency.exponentialRampToValueAtTime(s.f1 * 0.5, tEnd);

      vib.type = 'sine';
      vib.frequency.setValueAtTime(14, t0);
      vibGain.gain.setValueAtTime(10, t0);
      vib.connect(vibGain);
      vibGain.connect(osc.frequency);

      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(860, t0);

      gain.gain.setValueAtTime(0.0008, t0);
      gain.gain.linearRampToValueAtTime(s.peak, t0 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0008, tEnd);

      osc.connect(lpf);
      sub.connect(lpf);
      lpf.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t0);
      sub.start(t0);
      vib.start(t0);
      osc.stop(tEnd + 0.04);
      sub.stop(tEnd + 0.04);
      vib.stop(tEnd + 0.04);
    }

    // Soft owl wing whoosh into darkness
    const buf = this.getCachedNoiseBuffer(ctx, 'owlWing', 0.72, (data, wingLen) => {
      for (let i = 0; i < wingLen; i++) {
        const p = i / wingLen;
        data[i] = (Math.random() * 2 - 1) * Math.sin(p * Math.PI) * (0.45 + 0.55 * Math.sin(p * Math.PI * 4.0));
      }
    });
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.72);
    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.09, now);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    noise.connect(filter);
    filter.connect(wGain);
    wGain.connect(this.sfxGain);
    noise.start(now);
  }

  public playHeroSalute(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playHit(true);
    this.playTone(293.66, 0.55, 'triangle', 0.12, this.sfxGain, 1800, 0.02);
    window.setTimeout(() => {
      if (this.sfxGain) {
        this.playTone(440.0, 0.72, 'triangle', 0.11, this.sfxGain, 2100, 0.02);
      }
    }, 90);
  }

  public playWarHorn(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.unlockAndStartMusic();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(146.8, now + 0.35);
    osc.frequency.exponentialRampToValueAtTime(98, now + 1.15);

    osc2.frequency.setValueAtTime(55, now);
    osc2.frequency.exponentialRampToValueAtTime(73.4, now + 0.35);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(760, now + 0.3);
    filter.frequency.exponentialRampToValueAtTime(240, now + 1.2);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 1.3);
    osc2.stop(now + 1.3);
  }

  public playBossTelegraph(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(235, now + 0.45);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  public playBossPhaseRoar(phase: 2 | 3): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    sub.type = 'sine';
    const startFreq = phase === 3 ? 118 : 96;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 1.25);

    sub.frequency.setValueAtTime(startFreq * 0.55, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 1.3);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(phase === 3 ? 920 : 640, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 1.3);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(phase === 3 ? 0.24 : 0.19, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    sub.start(now);
    osc.stop(now + 1.4);
    sub.stop(now + 1.4);

    if (phase === 3) {
      this.playThunderClap();
    }
  }

  public playVictoryFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const notes = [293.66, 369.99, 440.0, 587.33];
    notes.forEach((n, idx) => {
      window.setTimeout(() => {
        if (this.sfxGain) {
          this.playTone(n, 0.9, 'triangle', 0.13, this.sfxGain, 2200, 0.03);
        }
      }, idx * 140);
    });
  }

  public playDefeatToll(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playTone(110, 1.4, 'sawtooth', 0.14, this.sfxGain, 320, 0.06);
    window.setTimeout(() => {
      if (this.sfxGain) {
        this.playTone(82.41, 1.7, 'sawtooth', 0.15, this.sfxGain, 240, 0.08);
      }
    }, 320);
  }

  public playEventVoice(cueKey: string, text: string, lang: LanguageCode): void {
    if (this.muted || !text || typeof window === 'undefined') return;
    const now = Date.now();
    if (cueKey === this.lastVoiceCue && now - this.lastVoiceMs < 4000) return;
    if (now - this.lastVoiceMs < 2400) return;
    this.lastVoiceMs = now;
    this.lastVoiceCue = cueKey;

    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance === 'undefined') {
      return;
    }
    try {
      const utter = new window.SpeechSynthesisUtterance(text);
      utter.lang = VOICE_LANG_MAP[lang] ?? 'en-US';
      utter.rate = 0.95;
      utter.pitch = 0.88;
      utter.volume = Math.max(0, Math.min(1, this.voiceVolume * this.masterVolume));
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);
    } catch {
      // Headless or speech-blocked browser: ignore safely
    }
  }

  public playJump(): void {
    this.playFreqSweep('triangle', 140, 320, 0.18, 0.14, 0.22, 0.23);
  }

  public playHit(heavy = false, parry = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    if (!this.canTriggerSfx(heavy ? 'hitHeavy' : 'hitLight', heavy ? 42 : 38)) return;
    const now = ctx.currentTime;
    const pitchJitter = 0.92 + Math.random() * 0.16;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime((heavy ? 185 : 260) * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + (heavy ? 0.19 : 0.1));

    gain.gain.setValueAtTime(heavy ? 0.16 : 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.21 : 0.11));

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + 0.22);

    if (parry || heavy) {
      // Metallic ring harmonic for shield parries and heavy steel cleaves
      const ring = ctx.createOscillator();
      const ringFilter = ctx.createBiquadFilter();
      const ringGain = ctx.createGain();
      ring.type = 'sine';
      const ringFreq = (parry ? 1480 : 920) * pitchJitter;
      ring.frequency.setValueAtTime(ringFreq, now);
      ring.frequency.exponentialRampToValueAtTime(ringFreq * 0.72, now + (parry ? 0.19 : 0.11));
      ringFilter.type = 'bandpass';
      ringFilter.frequency.setValueAtTime(ringFreq, now);
      ringFilter.Q.setValueAtTime(parry ? 6.5 : 3.0, now);

      ringGain.gain.setValueAtTime(parry ? 0.095 : 0.042, now);
      ringGain.gain.exponentialRampToValueAtTime(0.0008, now + (parry ? 0.2 : 0.12));

      ring.connect(ringFilter);
      ringFilter.connect(ringGain);
      ringGain.connect(this.sfxGain);
      ring.onended = () => {
        ring.disconnect();
        ringFilter.disconnect();
        ringGain.disconnect();
      };
      ring.start(now);
      ring.stop(now + (parry ? 0.21 : 0.13));
    }
  }

  public playWaterSplash(intensity = 1): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    if (!this.canTriggerSfx('splash', 85)) return;
    const now = ctx.currentTime;
    const clamped = Math.max(0.35, Math.min(1.4, intensity));
    const buf = this.getCachedNoiseBuffer(ctx, 'waterSplash', 0.28, (ch, len) => {
      for (let i = 0; i < len; i++) {
        const p = i / len;
        const env = Math.sin(Math.min(1, p * 4) * (Math.PI * 0.5)) * Math.pow(1 - p, 1.5);
        ch[i] = (Math.random() * 2 - 1) * env;
      }
    });
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.setValueAtTime(0.9 + Math.random() * 0.22, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1080, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.24);
    filter.Q.setValueAtTime(1.25, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.095 * clamped, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    src.start(now);
  }

  public playSanctumChord(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const notes = [220, 329.63, 440, 659.25];
    for (let i = 0; i < notes.length; i++) {
      const t0 = now + i * 0.055;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(notes[i], t0);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1900, t0);
      gain.gain.setValueAtTime(0.0008, t0);
      gain.gain.linearRampToValueAtTime(0.075 - i * 0.01, t0 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.75);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.onended = () => {
        osc.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
      osc.start(t0);
      osc.stop(t0 + 0.78);
    }
  }

  public playThunderClap(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const buffer = this.getCachedNoiseBuffer(ctx, 'thunderClap', 0.55, (data, bufferSize, sr) => {
      const invDecay = 1 / (sr * 0.14);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i * invDecay);
      }
    });
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 0.5);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.onended = () => {
      noise.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    noise.start(now);
  }

  public playChime(high = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    const base = high ? 523.25 : 329.63;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.25, now + 0.18);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playArrow(): void {
    if (this.muted || !this.canTriggerSfx('arrow', 45)) return;
    this.playFreqSweep('triangle', 620 + Math.random() * 90, 210, 0.08, 0.045, 0.09, 0.1);
  }

  public playOrderAck(): void {
    if (this.muted || !this.canTriggerSfx('orderAck', 40)) return;
    this.playFreqSweep('triangle', 165, 110, 0.08, 0.07, 0.09, 0.1);
  }

  public playFrostNova(): void {
    this.playFreqSweep('sine', 980, 280, 0.42, 0.14, 0.44, 0.46);
  }

  public playWolfHowl(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(390, now + 0.25);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.65);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.7);
  }

  public playBuildComplete(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playChime(true);
    this.playHit(false);
  }

  public playUpgradeComplete(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playChime(true);
    window.setTimeout(() => this.playChime(true), 110);
  }

  public playRelicPickup(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playChime(false);
    window.setTimeout(() => this.playChime(true), 80);
  }

  public playParchmentRustle(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const buffer = this.getCachedNoiseBuffer(ctx, 'parchmentRustle', 0.085, (ch, len) => {
      for (let i = 0; i < len; i++) {
        const env = Math.sin((i / len) * Math.PI);
        ch[i] = (Math.random() * 2 - 1) * env * 0.35;
      }
    });
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1950, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    src.start(now);
  }

  public playWoodLatch(): void {
    this.playFreqSweep('triangle', 215, 98, 0.055, 0.075, 0.06, 0.065);
  }

  public playMechClick(): void {
    this.playFreqSweep('sine', 980, 420, 0.032, 0.048, 0.036, 0.04);
  }

  public playDistantThunder(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const buffer = this.getCachedNoiseBuffer(ctx, 'distantThunder', 0.9, (ch, len) => {
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.sin(Math.min(1, t * 5) * (Math.PI * 0.5)) * Math.pow(1 - t, 1.8);
        ch[i] = (Math.random() * 2 - 1) * env * 0.45;
      }
    });
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160, now);
    filter.frequency.exponentialRampToValueAtTime(52, now + 0.85);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.88);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    src.start(now);
  }
}

export const audioEngine = new SlavicAudioEngine();
