import { state } from './state.js';
import { recordSessionTime } from './stats.js';
import { recordPracticeSession } from './reporting-service.js';
import { markCloudDataDirty } from './cloud-sync-service.js';

let timerInterval = null;

export function startSessionTimer(element) {
  if (state.sessionActive) return;

  state.sessionStart = Date.now();
  state.sessionActive = true;

  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if (!state.sessionStart) return;
    const diff = Date.now() - state.sessionStart;
    element.textContent = formatSessionTime(diff);
  }, 1000);
}

export function resetSessionTimer(element) {
  stopAndRecordSession();
  element.textContent = 'Session: 00:00:00';
}

export function stopAndRecordSession() {
  if (!state.sessionActive || !state.sessionStart) return null;

  const elapsed = Date.now() - state.sessionStart;
  let session = null;

  if (elapsed > 1000) {
    recordSessionTime(state.mantra, elapsed);
    session = recordPracticeSession({
      mantra: state.mantra,
      durationMs: elapsed,
      malas: state.malas
    });
    markCloudDataDirty('session_recorded');
  }

  state.sessionStart = null;
  state.sessionActive = false;

  clearInterval(timerInterval);
  timerInterval = null;
  return session;
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopAndRecordSession();
  }
});

export function formatSessionTime(ms) {
  const h = String(Math.floor(ms / 3600000)).padStart(2, '0');
  const m = String(Math.floor(ms / 60000) % 60).padStart(2, '0');
  const s = String(Math.floor(ms / 1000) % 60).padStart(2, '0');
  return `Session: ${h}:${m}:${s}`;
}
