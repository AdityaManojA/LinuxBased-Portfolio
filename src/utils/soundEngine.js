/**
 * Sound Engine — Web Audio API synthesized sounds for the portfolio OS.
 * No audio files required. All sounds are synthesized in real-time.
 */

let audioCtx = null;
let soundEnabled = true;
let hasInteracted = false;

const STORAGE_KEY = 'portfolio_sound_enabled';

/** Initialize audio context on first user interaction */
function getCtx() {
  if (!hasInteracted) return null;
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

/** Mark user has interacted (call on first click/keypress) */
export function markInteracted() {
  hasInteracted = true;
  const stored = localStorage.getItem(STORAGE_KEY);
  soundEnabled = stored === null ? true : stored === 'true';
}

/** Get/set sound enabled state */
export function isSoundEnabled() {
  return soundEnabled;
}

export function setSoundEnabled(enabled) {
  soundEnabled = enabled;
  localStorage.setItem(STORAGE_KEY, String(enabled));
}

export function toggleSound() {
  setSoundEnabled(!soundEnabled);
  return soundEnabled;
}

/**
 * Play a synthesized beep
 * @param {Object} opts
 */
function playTone({ freq = 440, type = 'sine', duration = 0.1, volume = 0.1, attack = 0.005, decay = 0.05, detune = 0 } = {}) {
  if (!soundEnabled || !hasInteracted) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = type;
    osc.frequency.value = freq;
    osc.detune.value = detune;

    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, now + attack + decay + duration);

    osc.start(now);
    osc.stop(now + attack + decay + duration + 0.05);
  } catch (_) {
    // Silently fail — sound is never essential
  }
}

/** Tiny mechanical click for button presses */
export function playClick() {
  playTone({ freq: 1200, type: 'square', duration: 0.02, volume: 0.06, attack: 0.001, decay: 0.03 });
}

/** Soft blip for folder opens */
export function playOpen() {
  playTone({ freq: 880, type: 'sine', duration: 0.08, volume: 0.08, attack: 0.005, decay: 0.1 });
  setTimeout(() => playTone({ freq: 1100, type: 'sine', duration: 0.06, volume: 0.06, attack: 0.005, decay: 0.08 }), 60);
}

/** Quiet confirmation beep for successful commands */
export function playSuccess() {
  playTone({ freq: 660, type: 'sine', duration: 0.1, volume: 0.07, attack: 0.005, decay: 0.12 });
  setTimeout(() => playTone({ freq: 880, type: 'sine', duration: 0.1, volume: 0.07, attack: 0.005, decay: 0.15 }), 100);
}

/** Subtle low error blip */
export function playError() {
  playTone({ freq: 180, type: 'sawtooth', duration: 0.15, volume: 0.05, attack: 0.01, decay: 0.2 });
}

/** Boot-up sound sequence */
export function playBoot() {
  [440, 550, 660, 880].forEach((freq, i) => {
    setTimeout(() => playTone({ freq, type: 'sine', duration: 0.12, volume: 0.06, attack: 0.01, decay: 0.15 }), i * 120);
  });
}

/** Login/enter system sound */
export function playLogin() {
  [660, 880, 1100, 1320, 880].forEach((freq, i) => {
    setTimeout(() => playTone({ freq, type: 'sine', duration: 0.1, volume: 0.07, attack: 0.005, decay: 0.12 }), i * 80);
  });
}

/** Mode select sound */
export function playSelect() {
  playTone({ freq: 550, type: 'triangle', duration: 0.1, volume: 0.07, attack: 0.005, decay: 0.12 });
}
