import type { GameModeId } from '../types/game';
import { getSharedAudioContext } from './oceanAudio';

export interface MusicSyncOptions {
  modeId: GameModeId;
  active: boolean;
  paused: boolean;
  enabled: boolean;
  volume: number; // 0..1
}

interface ChordProgressionStep {
  padNotes: readonly number[];
  melodyPattern: readonly (number | null)[];
}

interface TrackProfile {
  stepDurationSeconds: number;
  chordBars: readonly ChordProgressionStep[];
  padFilterMinHz: number;
  padFilterMaxHz: number;
  swellFreqHz: number;
  bellBrightness: number;
}

// Track 1: Ocean Explorer — Peaceful, spacious, deep underwater currents
const OCEAN_EXPLORER_PROFILE: TrackProfile = {
  stepDurationSeconds: 4.2,
  padFilterMinHz: 320,
  padFilterMaxHz: 560,
  swellFreqHz: 240,
  bellBrightness: 0.12,
  chordBars: [
    // Cmaj9 -> spacious warm opening
    {
      padNotes: [130.81, 196.0, 246.94, 293.66], // C3, G3, B3, D4
      melodyPattern: [523.25, null, 659.25, 587.33], // C5 ... E5, D5
    },
    // Am9 -> calm deep drift
    {
      padNotes: [110.0, 164.81, 246.94, 261.63], // A2, E3, B3, C4
      melodyPattern: [493.88, null, 392.0, null], // B4 ... G4 ...
    },
    // Fmaj7sus2 -> gentle wondrous swell
    {
      padNotes: [174.61, 220.0, 261.63, 329.63], // F3, A3, C4, E4
      melodyPattern: [440.0, 523.25, null, 659.25], // A4, C5 ... E5
    },
    // G6 -> serene cadence returning effortlessly
    {
      padNotes: [146.83, 196.0, 246.94, 329.63], // D3, G3, B3, E4
      melodyPattern: [587.33, null, 493.88, 392.0], // D5 ... B4, G4
    },
  ],
};

// Track 2: Coral Explorer — Slightly brighter, gently playful sunlit coral reef
const CORAL_EXPLORER_PROFILE: TrackProfile = {
  stepDurationSeconds: 3.4,
  padFilterMinHz: 420,
  padFilterMaxHz: 740,
  swellFreqHz: 340,
  bellBrightness: 0.2,
  chordBars: [
    // Fmaj7 -> sunlit reef warmth
    {
      padNotes: [174.61, 220.0, 261.63, 329.63], // F3, A3, C4, E4
      melodyPattern: [523.25, 659.25, 587.33, null], // C5, E5, D5 ...
    },
    // Dm9 -> gentle playful current
    {
      padNotes: [146.83, 220.0, 261.63, 329.63], // D3, A3, C4, E4
      melodyPattern: [440.0, 523.25, 659.25, 698.46], // A4, C5, E5, F5
    },
    // Bbmaj7 -> bright coral bloom
    {
      padNotes: [116.54, 174.61, 220.0, 293.66], // Bb2, F3, A3, D4
      melodyPattern: [587.33, null, 523.25, 440.0], // D5 ... C5, A4
    },
    // C6 -> relaxed loop back to Fmaj7
    {
      padNotes: [130.81, 196.0, 220.0, 329.63], // C3, G3, A3, E4
      melodyPattern: [392.0, 523.25, 440.0, null], // G4, C5, A4 ...
    },
  ],
};

// Keep background music comfortably quieter than discovery chime (0.09 peak)
const MAX_MUSIC_MASTER_GAIN = 0.22;
export const DEFAULT_MUSIC_VOLUME = 0.45;

/**
 * Generates original, gapless, relaxing Web Audio ambient music tailored to
 * Ocean Explorer and Coral Explorer without overlapping instances or external files.
 */
class UnderwaterMusicManager {
  private token = 0;
  private currentMode: GameModeId | null = null;
  private isPlaying = false;
  private isPaused = false;
  private barIndex = 0;

  private masterGain: GainNode | null = null;
  private bellBusGain: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;

  private persistentNodes: AudioNode[] = [];
  private activeVoiceStops: Array<{ endAtSec: number; stop: () => void }> = [];
  private schedulerId: number | null = null;

  private lastVolume = DEFAULT_MUSIC_VOLUME;

  /** Ensures the shared AudioContext is resumed within a user gesture handler. */
  public unlock(): void {
    getSharedAudioContext();
  }

  public sync(options: MusicSyncOptions): void {
    this.lastVolume = Math.max(0, Math.min(1, options.volume));

    if (!options.active || !options.enabled) {
      this.stop();
      return;
    }

    if (!this.isPlaying || this.currentMode !== options.modeId) {
      this.start(options.modeId);
    }

    this.applyPauseAndVolume(options.paused, this.lastVolume);
  }

  public stop(): void {
    this.token += 1;
    this.isPlaying = false;
    this.isPaused = false;
    this.currentMode = null;

    if (this.schedulerId !== null) {
      window.clearTimeout(this.schedulerId);
      this.schedulerId = null;
    }

    const ctx = getSharedAudioContext();
    if (ctx && this.masterGain) {
      try {
        const now = ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(
          Math.max(0.0001, this.masterGain.gain.value),
          now,
        );
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
      } catch {
        // Ignore cleanup scheduling errors on teardown
      }
    }

    this.cleanupAudioNodesDelayed(280);
  }

  private start(modeId: GameModeId): void {
    // Ensure zero overlapping tracks when switching modes
    this.stopImmediate();

    const ctx = getSharedAudioContext();
    if (!ctx) {
      return;
    }

    const sessionToken = ++this.token;
    const profile =
      modeId === 'ocean-explorer'
        ? OCEAN_EXPLORER_PROFILE
        : CORAL_EXPLORER_PROFILE;

    this.currentMode = modeId;
    this.isPlaying = true;
    this.isPaused = false;
    this.barIndex = 0;

    try {
      const now = ctx.currentTime;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.connect(ctx.destination);

      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(
        (profile.padFilterMinHz + profile.padFilterMaxHz) / 2,
        now,
      );
      padFilter.Q.setValueAtTime(0.7, now);

      // Slow ocean swell LFO on pad filter
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.065, now);
      lfoGain.gain.setValueAtTime(
        (profile.padFilterMaxHz - profile.padFilterMinHz) / 2,
        now,
      );
      lfo.connect(lfoGain);
      lfoGain.connect(padFilter.frequency);
      lfo.start(now);

      const padBusGain = ctx.createGain();
      padBusGain.gain.setValueAtTime(0.65, now);
      padFilter.connect(padBusGain);
      padBusGain.connect(masterGain);

      const bellBusGain = ctx.createGain();
      bellBusGain.gain.setValueAtTime(0.55, now);
      bellBusGain.connect(masterGain);

      // Gentle filtered aquatic ambient texture (whisper soft)
      const noiseDuration = 4;
      const noiseBuffer = ctx.createBuffer(
        1,
        Math.floor(ctx.sampleRate * noiseDuration),
        ctx.sampleRate,
      );
      const channel = noiseBuffer.getChannelData(0);
      let smooth = 0;
      for (let i = 0; i < channel.length; i += 1) {
        const white = Math.random() * 2 - 1;
        smooth = smooth * 0.96 + white * 0.04;
        channel[i] = smooth * 2.2;
      }

      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      const waterFilter = ctx.createBiquadFilter();
      waterFilter.type = 'bandpass';
      waterFilter.frequency.setValueAtTime(profile.swellFreqHz, now);
      waterFilter.Q.setValueAtTime(1.4, now);

      const waterGain = ctx.createGain();
      waterGain.gain.setValueAtTime(0.045, now);

      noiseSource.connect(waterFilter);
      waterFilter.connect(waterGain);
      waterGain.connect(masterGain);
      noiseSource.start(now);

      this.masterGain = masterGain;
      this.bellBusGain = bellBusGain;
      this.padFilter = padFilter;
      this.persistentNodes = [
        lfo,
        lfoGain,
        noiseSource,
        waterFilter,
        waterGain,
        padFilter,
        padBusGain,
        bellBusGain,
        masterGain,
      ];

      this.activeVoiceStops.push(
        {
          endAtSec: Infinity,
          stop: () => {
            try {
              lfo.stop();
            } catch {
              // Already stopped
            }
          },
        },
        {
          endAtSec: Infinity,
          stop: () => {
            try {
              noiseSource.stop();
            } catch {
              // Already stopped
            }
          },
        },
      );

      this.scheduleNextBar(sessionToken, profile);
    } catch {
      this.stopImmediate();
    }
  }

  private applyPauseAndVolume(paused: boolean, volume: number): void {
    const wasPaused = this.isPaused;
    this.isPaused = paused;

    const ctx = getSharedAudioContext();
    if (!ctx || !this.masterGain) {
      return;
    }

    const targetGain = paused
      ? 0.0001
      : Math.max(0.0001, volume * MAX_MUSIC_MASTER_GAIN);

    try {
      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(
        Math.max(0.0001, this.masterGain.gain.value),
        now,
      );
      this.masterGain.gain.linearRampToValueAtTime(
        targetGain,
        now + (paused ? 0.4 : 0.7),
      );
    } catch {
      // Ignore transient Web Audio errors
    }

    if (wasPaused && !paused && this.isPlaying && this.currentMode) {
      if (this.schedulerId === null) {
        const profile =
          this.currentMode === 'ocean-explorer'
            ? OCEAN_EXPLORER_PROFILE
            : CORAL_EXPLORER_PROFILE;
        this.scheduleNextBar(this.token, profile);
      }
    }
  }

  private scheduleNextBar(token: number, profile: TrackProfile): void {
    if (token !== this.token || !this.isPlaying || this.isPaused) {
      this.schedulerId = null;
      return;
    }

    const ctx = getSharedAudioContext();
    if (!ctx || !this.padFilter || !this.bellBusGain) {
      this.schedulerId = null;
      return;
    }

    const step = profile.chordBars[this.barIndex % profile.chordBars.length];
    this.barIndex = (this.barIndex + 1) % profile.chordBars.length;

    // Prune already-finished short note/pad stoppers to keep memory constant
    this.activeVoiceStops = this.activeVoiceStops.filter(
      (entry) => entry.endAtSec >= ctx.currentTime - 0.5,
    );

    const barStart = ctx.currentTime + 0.04;
    const duration = profile.stepDurationSeconds;
    const crossfade = 0.85;

    // Schedule warm pad chord with smooth overlap
    for (const freq of step.padNotes) {
      this.playPadTone(
        ctx,
        this.padFilter,
        freq,
        barStart,
        duration + crossfade,
        0.085 / step.padNotes.length,
      );
    }

    // Schedule gentle floating piano / bell notes inside the bar
    const subStep = duration / step.melodyPattern.length;
    step.melodyPattern.forEach((freq, idx) => {
      if (freq === null || !this.bellBusGain) {
        return;
      }
      this.playAquaticBellNote(
        ctx,
        this.bellBusGain,
        freq,
        barStart + idx * subStep + 0.15,
        profile.bellBrightness,
      );
    });

    this.schedulerId = window.setTimeout(
      () => {
        this.schedulerId = null;
        this.scheduleNextBar(token, profile);
      },
      Math.max(500, duration * 1000 - 80),
    );
  }

  private playPadTone(
    ctx: AudioContext,
    destination: AudioNode,
    frequency: number,
    startTime: number,
    totalDuration: number,
    peakGain: number,
  ): void {
    try {
      const oscMain = ctx.createOscillator();
      const oscWarm = ctx.createOscillator();
      const voiceGain = ctx.createGain();

      oscMain.type = 'sine';
      oscMain.frequency.setValueAtTime(frequency, startTime);

      // Gentle detuned warmth + soft triangle body
      oscWarm.type = 'triangle';
      oscWarm.frequency.setValueAtTime(frequency * 1.003, startTime);

      const warmTrim = ctx.createGain();
      warmTrim.gain.setValueAtTime(0.32, startTime);

      voiceGain.gain.setValueAtTime(0.0001, startTime);
      voiceGain.gain.linearRampToValueAtTime(peakGain, startTime + 1.1);
      voiceGain.gain.setValueAtTime(peakGain, startTime + totalDuration - 1.1);
      voiceGain.gain.linearRampToValueAtTime(0.0001, startTime + totalDuration);

      oscMain.connect(voiceGain);
      oscWarm.connect(warmTrim);
      warmTrim.connect(voiceGain);
      voiceGain.connect(destination);

      oscMain.start(startTime);
      oscWarm.start(startTime);
      oscMain.stop(startTime + totalDuration + 0.05);
      oscWarm.stop(startTime + totalDuration + 0.05);

      this.activeVoiceStops.push({
        endAtSec: startTime + totalDuration + 0.1,
        stop: () => {
          try {
            oscMain.stop();
            oscWarm.stop();
          } catch {
            // Already ended
          }
        },
      });
    } catch {
      // Ignore cleanup/timing edge cases
    }
  }

  private playAquaticBellNote(
    ctx: AudioContext,
    destination: AudioNode,
    frequency: number,
    startTime: number,
    brightness: number,
  ): void {
    try {
      const fundamental = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const overtoneGain = ctx.createGain();
      const noteGain = ctx.createGain();

      fundamental.type = 'sine';
      fundamental.frequency.setValueAtTime(frequency, startTime);

      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(frequency * 2, startTime);
      overtoneGain.gain.setValueAtTime(brightness, startTime);

      // Soft rounded envelope — never harsh or sudden
      noteGain.gain.setValueAtTime(0.0001, startTime);
      noteGain.gain.linearRampToValueAtTime(0.048, startTime + 0.04);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 2.3);

      fundamental.connect(noteGain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(noteGain);
      noteGain.connect(destination);

      fundamental.start(startTime);
      overtone.start(startTime);
      fundamental.stop(startTime + 2.4);
      overtone.stop(startTime + 2.4);

      this.activeVoiceStops.push({
        endAtSec: startTime + 2.5,
        stop: () => {
          try {
            fundamental.stop();
            overtone.stop();
          } catch {
            // Already ended
          }
        },
      });
    } catch {
      // Ignore transient Web Audio errors
    }
  }

  private cleanupAudioNodesDelayed(delayMs: number): void {
    const nodes = this.persistentNodes;
    const stoppers = this.activeVoiceStops;
    this.persistentNodes = [];
    this.activeVoiceStops = [];
    this.masterGain = null;
    this.bellBusGain = null;
    this.padFilter = null;

    if (nodes.length === 0 && stoppers.length === 0) {
      return;
    }

    window.setTimeout(() => {
      for (const entry of stoppers) {
        entry.stop();
      }
      for (const node of nodes) {
        try {
          node.disconnect();
        } catch {
          // Already disconnected
        }
      }
    }, delayMs);
  }

  private stopImmediate(): void {
    this.token += 1;
    this.isPlaying = false;
    this.isPaused = false;
    this.currentMode = null;

    if (this.schedulerId !== null) {
      window.clearTimeout(this.schedulerId);
      this.schedulerId = null;
    }

    for (const entry of this.activeVoiceStops) {
      entry.stop();
    }
    for (const node of this.persistentNodes) {
      try {
        node.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    }

    this.activeVoiceStops = [];
    this.persistentNodes = [];
    this.masterGain = null;
    this.bellBusGain = null;
    this.padFilter = null;
  }
}

export const underwaterMusicManager = new UnderwaterMusicManager();
