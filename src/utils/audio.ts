import confetti from 'canvas-confetti';
import manifestData from '../data/audioManifest.json';

const manifest: Record<string, string> = manifestData as Record<string, string>;

let audioCtx: AudioContext | null = null;
let activeAudio: HTMLAudioElement | null = null;
let sfxEnabled = true;
let speakingListener: ((text: string | null) => void) | null = null;

export function setSfxEnabled(enabled: boolean) {
  sfxEnabled = enabled;
}

export function onSpeakingChange(cb: (text: string | null) => void) {
  speakingListener = cb;
  return () => {
    speakingListener = null;
  };
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctor) audioCtx = new Ctor();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType = 'triangle', gainVal = 0.14, delay = 0) {
  if (!sfxEnabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function sfxTap() {
  playTone(540, 0.06, 'sine', 0.08);
}

export function sfxCorrect() {
  playTone(523.25, 0.12, 'triangle', 0.15, 0);
  playTone(659.25, 0.12, 'triangle', 0.15, 0.07);
  playTone(783.99, 0.16, 'triangle', 0.16, 0.14);
  playTone(1046.5, 0.24, 'sine', 0.15, 0.21);
}

export function sfxWrong() {
  playTone(260, 0.14, 'triangle', 0.12, 0);
  playTone(196, 0.22, 'triangle', 0.12, 0.11);
}

export function sfxDiceTick() {
  playTone(320 + Math.random() * 240, 0.04, 'square', 0.04);
}

export function sfxSpinTick() {
  playTone(680, 0.035, 'triangle', 0.07);
}

export function sfxTimerTick(urgent = false) {
  playTone(urgent ? 880 : 620, 0.045, 'sine', urgent ? 0.11 : 0.05);
}

export function sfxBoom() {
  playTone(150, 0.25, 'sawtooth', 0.16, 0);
  playTone(95, 0.35, 'triangle', 0.18, 0.1);
}

export function sfxPowerUp() {
  playTone(587.33, 0.1, 'triangle', 0.14, 0);
  playTone(783.99, 0.1, 'triangle', 0.14, 0.07);
  playTone(987.77, 0.12, 'triangle', 0.15, 0.14);
  playTone(1174.66, 0.22, 'sine', 0.16, 0.21);
}

export function sfxVictory() {
  const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
  const times = [0, 0.09, 0.18, 0.27, 0.39, 0.49];
  notes.forEach((n, idx) => playTone(n, 0.22, 'triangle', 0.16, times[idx]));
  fireConfetti();
}

export function fireConfetti() {
  if (typeof window === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try {
    confetti({
      particleCount: 65,
      spread: 72,
      origin: { y: 0.65 },
      colors: ['#FF5A36', '#06B6D4', '#F59E0B', '#10B981', '#4F46E5'],
    });
  } catch {
    // ignore confetti errors in headless tests
  }
}

export function stopSpeaking() {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  speakingListener?.(null);
}

export function speakText(rawText: string) {
  const normalized = rawText.replace(/\s+/g, ' ').trim();
  if (!normalized) return;

  stopSpeaking();
  speakingListener?.(normalized);

  const relPath = manifest[normalized];
  if (relPath) {
    const audio = new Audio(`./${relPath}`);
    activeAudio = audio;
    audio.onended = () => {
      if (activeAudio === audio) {
        activeAudio = null;
        speakingListener?.(null);
      }
    };
    audio.onerror = () => {
      if (activeAudio === audio) activeAudio = null;
      fallbackSpeech(normalized);
    };
    audio.play().catch(() => {
      fallbackSpeech(normalized);
    });
    return;
  }

  fallbackSpeech(normalized);
}

function fallbackSpeech(text: string) {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = 'en-US';
    utt.rate = 0.92;
    utt.onend = () => speakingListener?.(null);
    utt.onerror = () => speakingListener?.(null);
    window.speechSynthesis.speak(utt);
  } else {
    speakingListener?.(null);
  }
}
