import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  isUiSoundEnabled,
  playUiSound,
  resetUiSoundCacheForTest,
  setUiSoundEnabled,
} from './sound';

describe('sound utility', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetUiSoundCacheForTest();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    resetUiSoundCacheForTest();
  });

  it('defaults UI sound to disabled and never constructs AudioContext when muted', () => {
    const audioCtor = vi.fn();
    vi.stubGlobal('AudioContext', audioCtor);

    expect(isUiSoundEnabled()).toBe(false);
    playUiSound('tap');
    playUiSound('success');

    expect(audioCtor).not.toHaveBeenCalled();
  });

  it('plays subtle synthesized tone only after explicit user enablement and respects reduced motion', () => {
    const start = vi.fn();
    const stop = vi.fn();
    const connect = vi.fn();
    const setValueAtTime = vi.fn();
    const exponentialRampToValueAtTime = vi.fn();

    class MockAudioContext {
      state = 'running';
      currentTime = 0;
      destination = {};
      resume = vi.fn().mockResolvedValue(undefined);
      createOscillator = vi.fn(() => ({
        type: 'sine',
        frequency: { setValueAtTime },
        connect,
        start,
        stop,
      }));
      createGain = vi.fn(() => ({
        gain: { setValueAtTime, exponentialRampToValueAtTime },
        connect,
      }));
    }

    vi.stubGlobal('AudioContext', MockAudioContext);

    setUiSoundEnabled(true);
    expect(isUiSoundEnabled()).toBe(true);
    expect(window.localStorage.getItem('stagepass_ui_sound_enabled')).toBe('true');

    playUiSound('success');
    expect(start).toHaveBeenCalledTimes(2);
    expect(stop).toHaveBeenCalledTimes(2);

    // Respects prefers-reduced-motion even when sound setting is on
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: true,
        media: '(prefers-reduced-motion: reduce)',
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );

    playUiSound('tap');
    expect(start).toHaveBeenCalledTimes(2);
  });

  it('handles environments missing AudioContext cleanly without throwing', () => {
    vi.stubGlobal('AudioContext', undefined);
    setUiSoundEnabled(true);
    expect(() => playUiSound('select')).not.toThrow();
  });
});
