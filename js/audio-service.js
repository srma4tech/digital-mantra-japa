const audio = new Audio();

let currentMantraId = '';
let status = 'idle';
let fallbackTimer = null;

function notify() {
  audio.dispatchEvent(new CustomEvent('mantraaudiochange'));
}

function setStatus(nextStatus) {
  status = nextStatus;
  notify();
}

function clearFallback() {
  if (!fallbackTimer) return;
  window.clearTimeout(fallbackTimer);
  fallbackTimer = null;
}

function playFallbackTone(mantra, speed) {
  clearFallback();

  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) {
    setStatus('idle');
    return;
  }

  const context = new Ctx();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const frequencyMap = {
    'om-namah-shivaya': 220,
    waheguru: 247,
    'hare-krishna': 294
  };

  oscillator.type = 'sine';
  oscillator.frequency.value = frequencyMap[mantra.id] || 220;
  gain.gain.value = 0.035;

  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();

  fallbackTimer = window.setTimeout(() => {
    oscillator.stop();
    context.close?.();
    setStatus('idle');
  }, Math.max(500, 1600 / speed));
}

function loadMantra(mantra) {
  if (currentMantraId === mantra.id && audio.src) return;

  clearFallback();
  audio.pause();
  currentMantraId = mantra.id;
  audio.src = mantra.audio || '';
  audio.currentTime = 0;
  audio.preload = 'metadata';
}

export async function playMantraAudio(mantra, options = {}) {
  if (!mantra) return;

  loadMantra(mantra);
  audio.loop = Boolean(options.loop);
  audio.playbackRate = Number(options.speed) || 1;

  if (options.restart) {
    audio.currentTime = 0;
  }

  if (!mantra.audio) {
    setStatus('playing');
    playFallbackTone(mantra, audio.playbackRate);
    return;
  }

  try {
    await audio.play();
    setStatus('playing');
  } catch {
    setStatus('playing');
    playFallbackTone(mantra, audio.playbackRate);
  }
}

export function pauseMantraAudio() {
  clearFallback();
  audio.pause();
  setStatus('paused');
}

export function resumeMantraAudio(mantra, options = {}) {
  return playMantraAudio(mantra, options);
}

export function replayMantraAudio(mantra, options = {}) {
  return playMantraAudio(mantra, { ...options, restart: true });
}

export function setMantraAudioLoop(enabled) {
  audio.loop = Boolean(enabled);
}

export function setMantraAudioSpeed(speed) {
  audio.playbackRate = Number(speed) || 1;
}

export function getMantraAudioState() {
  return {
    currentMantraId,
    status,
    duration: audio.duration || 0,
    currentTime: audio.currentTime || 0
  };
}

export function subscribeToMantraAudio(callback) {
  const handler = () => callback(getMantraAudioState());
  audio.addEventListener('mantraaudiochange', handler);
  audio.addEventListener('play', handler);
  audio.addEventListener('pause', handler);
  audio.addEventListener('ended', handler);
  audio.addEventListener('loadedmetadata', handler);
  audio.addEventListener('timeupdate', handler);

  return () => {
    audio.removeEventListener('mantraaudiochange', handler);
    audio.removeEventListener('play', handler);
    audio.removeEventListener('pause', handler);
    audio.removeEventListener('ended', handler);
    audio.removeEventListener('loadedmetadata', handler);
    audio.removeEventListener('timeupdate', handler);
  };
}

audio.addEventListener('ended', () => {
  if (!audio.loop) {
    setStatus('idle');
  }
});

audio.addEventListener('pause', () => {
  if (!audio.ended && status === 'playing') {
    status = 'paused';
  }
});
