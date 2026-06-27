import { state } from './state.js';

function liveRegion() {
  return document.getElementById('appLiveRegion');
}

export function announceMessage(message, options = {}) {
  if (!message) return;

  const region = liveRegion();
  if (region) {
    region.textContent = '';
    window.setTimeout(() => {
      region.textContent = message;
    }, 20);
  }

  if (options.voice && state.voiceAnnouncements && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.rate = 0.92;
    utterance.pitch = 0.95;
    window.speechSynthesis.speak(utterance);
  }
}

export function performHaptic(pattern = 20) {
  if (!state.hapticFeedback) return;
  navigator.vibrate?.(pattern);
}

export function announceMalaStarted() {
  announceMessage('Mala Started', { voice: true });
  performHaptic(35);
}

export function announceMalaCompleted() {
  announceMessage('Mala Completed', { voice: true });
  performHaptic([45, 40, 45]);
}

export function announceDailyGoalAchieved() {
  announceMessage('Daily Goal Achieved', { voice: true });
  performHaptic([60, 50, 60, 50, 60]);
}
