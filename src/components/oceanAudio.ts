/**
 * Soft, pleasant Web Audio API chime for gentle treasure discovery feedback.
 * Fails silently if Web Audio is unavailable or blocked.
 */

let sharedAudioContext: AudioContext | null = null;

/**
 * Returns the shared Web Audio API context, resuming it if suspended after user interaction.
 * Fails cleanly by returning null if Web Audio is unavailable.
 */
export function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const AudioCtx =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;

  if (!AudioCtx) {
    return null;
  }

  if (!sharedAudioContext) {
    sharedAudioContext = new AudioCtx();
  }

  if (sharedAudioContext.state === 'suspended') {
    void sharedAudioContext.resume().catch(() => {});
  }

  return sharedAudioContext;
}

/**
 * Plays a gentle two-note chime at low volume when a treasure is discovered.
 * Connects directly to destination so it remains independent of background music volume.
 */
export function playDiscoveryChime(): void {
  try {
    const ctx = getSharedAudioContext();
    if (!ctx) {
      return;
    }

    const now = ctx.currentTime;
    const notes = [523.25, 659.25]; // Gentle C5 -> E5

    notes.forEach((frequency, index) => {
      const startTime = now + index * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(0.09, startTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.48);
    });
  } catch {
    // Audio feedback is optional; ignore browser audio errors.
  }
}
