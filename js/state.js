function getNumber(key, fallback) {
  const value = Number(localStorage.getItem(key));
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

const guideDismissed = localStorage.getItem('guideDismissed') === 'true';
const storedPlaybackSpeed = Number(localStorage.getItem('playbackSpeed'));
const playbackSpeed = [0.75, 1, 1.25, 1.5].includes(storedPlaybackSpeed)
  ? storedPlaybackSpeed
  : 1;
const fontSizeMode = ['normal', 'large', 'extra-large'].includes(localStorage.getItem('fontSizeMode'))
  ? localStorage.getItem('fontSizeMode')
  : (localStorage.getItem('largeText') === 'true' ? 'large' : 'normal');

export const state = {
  beads: getNumber('beads', 0),
  malas: getNumber('malas', 0),
  lifetime: getNumber('lifetime', 0),

  mantra: localStorage.getItem('activeMantra') || 'Om Namah Shivaya',

  malaGoal: getNumber('malaGoal', 108) || 108,

  locked: false,
  sessionStart: null,
  sessionActive: false,
  guideOpen: !guideDismissed,
  analyticsEnabled: localStorage.getItem('analyticsEnabled') === 'true',
  activeView: localStorage.getItem('activeView') || 'home',
  largeText: localStorage.getItem('largeText') === 'true',
  selectedMantraId: localStorage.getItem('selectedMantraId') || '',
  loopAudio: localStorage.getItem('loopAudio') === 'true',
  playbackSpeed,
  transcriptLanguage: localStorage.getItem('transcriptLanguage') || 'sanskrit',
  screenReaderMode: localStorage.getItem('screenReaderMode') === 'true',
  voiceAnnouncements: localStorage.getItem('voiceAnnouncements') === 'true',
  hapticFeedback: localStorage.getItem('hapticFeedback') !== 'false',
  highContrast: localStorage.getItem('highContrast') === 'true',
  reducedMotion: localStorage.getItem('reducedMotion') === 'true',
  fontSizeMode,
  dyslexiaMode: localStorage.getItem('dyslexiaMode') === 'true'
};

export function clearSessionProgressFromStorage() {
  localStorage.removeItem('beads');
  localStorage.removeItem('malas');
}

export function persistState() {
  localStorage.setItem('beads', state.beads);
  localStorage.setItem('malas', state.malas);
  localStorage.setItem('lifetime', state.lifetime);
  localStorage.setItem('activeMantra', state.mantra);
  localStorage.setItem('malaGoal', state.malaGoal);
}

export function setGuideDismissed(value) {
  localStorage.setItem('guideDismissed', value ? 'true' : 'false');
}

export function setAnalyticsEnabled(value) {
  const enabled = Boolean(value);
  state.analyticsEnabled = enabled;
  localStorage.setItem('analyticsEnabled', enabled ? 'true' : 'false');
}

export function setActiveView(view) {
  state.activeView = view;
  localStorage.setItem('activeView', view);
}

export function setLargeText(value) {
  const enabled = Boolean(value);
  state.largeText = enabled;
  state.fontSizeMode = enabled ? 'large' : 'normal';
  localStorage.setItem('largeText', enabled ? 'true' : 'false');
  localStorage.setItem('fontSizeMode', state.fontSizeMode);
  document.documentElement.dataset.fontSize = state.fontSizeMode;
  document.documentElement.classList.toggle('large-text', enabled);
}

export function setFontSizeMode(value) {
  const mode = ['normal', 'large', 'extra-large'].includes(value) ? value : 'normal';
  state.fontSizeMode = mode;
  state.largeText = mode !== 'normal';
  localStorage.setItem('fontSizeMode', mode);
  localStorage.setItem('largeText', state.largeText ? 'true' : 'false');
  document.documentElement.dataset.fontSize = mode;
  document.documentElement.classList.toggle('large-text', state.largeText);
}

export function setSelectedMantraId(id) {
  state.selectedMantraId = id || '';
  if (state.selectedMantraId) {
    localStorage.setItem('selectedMantraId', state.selectedMantraId);
  } else {
    localStorage.removeItem('selectedMantraId');
  }
}

export function setLoopAudio(value) {
  const enabled = Boolean(value);
  state.loopAudio = enabled;
  localStorage.setItem('loopAudio', enabled ? 'true' : 'false');
}

export function setPlaybackSpeed(value) {
  const speed = Number(value);
  state.playbackSpeed = [0.75, 1, 1.25, 1.5].includes(speed) ? speed : 1;
  localStorage.setItem('playbackSpeed', String(state.playbackSpeed));
}

export function setTranscriptLanguage(value) {
  state.transcriptLanguage = ['sanskrit', 'hindi', 'english'].includes(value) ? value : 'sanskrit';
  localStorage.setItem('transcriptLanguage', state.transcriptLanguage);
}

export function setScreenReaderMode(value) {
  const enabled = Boolean(value);
  state.screenReaderMode = enabled;
  localStorage.setItem('screenReaderMode', enabled ? 'true' : 'false');
  document.documentElement.classList.toggle('screen-reader-mode', enabled);
}

export function setVoiceAnnouncements(value) {
  const enabled = Boolean(value);
  state.voiceAnnouncements = enabled;
  localStorage.setItem('voiceAnnouncements', enabled ? 'true' : 'false');
}

export function setHapticFeedback(value) {
  const enabled = Boolean(value);
  state.hapticFeedback = enabled;
  localStorage.setItem('hapticFeedback', enabled ? 'true' : 'false');
}

export function setHighContrast(value) {
  const enabled = Boolean(value);
  state.highContrast = enabled;
  localStorage.setItem('highContrast', enabled ? 'true' : 'false');
  document.documentElement.classList.toggle('high-contrast', enabled);
}

export function setReducedMotion(value) {
  const enabled = Boolean(value);
  state.reducedMotion = enabled;
  localStorage.setItem('reducedMotion', enabled ? 'true' : 'false');
  document.documentElement.classList.toggle('reduce-motion', enabled);
}

export function setDyslexiaMode(value) {
  const enabled = Boolean(value);
  state.dyslexiaMode = enabled;
  localStorage.setItem('dyslexiaMode', enabled ? 'true' : 'false');
  document.documentElement.classList.toggle('dyslexia-mode', enabled);
}

export function resetSessionState() {
  state.beads = 0;
  state.malas = 0;
  state.sessionStart = null;
  state.sessionActive = false;
  clearSessionProgressFromStorage();
}
