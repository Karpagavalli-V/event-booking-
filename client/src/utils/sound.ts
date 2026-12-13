export type UiSoundKind = 'tap' | 'select' | 'success' | 'error';

const SOUND_PREF_KEY = 'stagepass_ui_sound_enabled';
const listeners = new Set<() => void>();

let cachedEnabled: boolean | null = null;
let sharedAudioContext: AudioContext | null = null;

function readStoredPreference(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.localStorage?.getItem(SOUND_PREF_KEY) === 'true';
  } catch {
    return false;
  }
}

export function isUiSoundEnabled(): boolean {
  if (cachedEnabled === null) {
    cachedEnabled = readStoredPreference();
  }
  return cachedEnabled;
}

export function setUiSoundEnabled(enabled: boolean): boolean {
  cachedEnabled = enabled;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage?.setItem(SOUND_PREF_KEY, enabled ? 'true' : 'false');
    } catch {
      // Ignore storage failures in restricted contexts.
    }
  }
  for (const listener of listeners) {
    listener();
  }
  return cachedEnabled;
}

export function resetUiSoundCacheForTest(): void {
  cachedEnabled = null;
  sharedAudioContext = null;
}

export function subscribeUiSound(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function resolveAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const AudioCtor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioCtor) {
    return null;
  }

  try {
    if (!sharedAudioContext) {
      sharedAudioContext = new AudioCtor();
    }
    if (sharedAudioContext.state === 'suspended') {
      void sharedAudioContext.resume().catch(() => {});
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

function triggerToneStep(
  ctx: AudioContext,
  frequencyHz: number,
  startOffsetSec: number,
  durationSec: number,
  gainPeak: number,
  type: OscillatorType = 'sine',
): void {
  const startTime = ctx.currentTime + startOffsetSec;
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequencyHz, startTime);

  gainNode.gain.setValueAtTime(0.0001, startTime);
  gainNode.gain.exponentialRampToValueAtTime(gainPeak, startTime + 0.012);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);

  oscillator.start(startTime);
  oscillator.stop(startTime + durationSec + 0.01);
}

/**
 * Plays an ultra-subtle Web Audio feedback tone ONLY when the user has
 * explicitly enabled audio effects (`isUiSoundEnabled()`). Never autoplays.
 */
export function playUiSound(kind: UiSoundKind): void {
  if (!isUiSoundEnabled()) {
    return;
  }

  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }

  const ctx = resolveAudioContext();
  if (!ctx) {
    return;
  }

  try {
    if (kind === 'tap') {
      triggerToneStep(ctx, 520, 0, 0.045, 0.025, 'sine');
    } else if (kind === 'select') {
      triggerToneStep(ctx, 640, 0, 0.06, 0.03, 'triangle');
    } else if (kind === 'success') {
      triggerToneStep(ctx, 523.25, 0, 0.08, 0.035, 'sine');
      triggerToneStep(ctx, 659.25, 0.065, 0.12, 0.04, 'sine');
    } else {
      triggerToneStep(ctx, 260, 0, 0.11, 0.03, 'triangle');
    }
  } catch {
    // Gracefully ignore audio scheduling constraints.
  }
}
