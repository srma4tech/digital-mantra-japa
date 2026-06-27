/**
 * app.js
 * -----------------------------------------
 * Application bootstrap & orchestration
 */

import { renderUI } from './ui.js';
import { incrementJapa } from './counter.js';
import { state, resetSessionState } from './state.js';
import { startSessionTimer, resetSessionTimer } from './timer.js';
import { loadDisplayPreferences, loadTheme } from './utils.js';
import { initAnalytics, trackEvent } from './analytics.js';
import { subscribeToMantraAudio } from './audio-service.js';
import { scheduleDailyReminder } from './notification-service.js';
import { initCloudSync, markCloudDataDirty } from './cloud-sync-service.js';
import { initGlobalErrorLogging } from './error-logging-service.js';
import { initializeMantraLibrary } from './mantra-library.js';
import {
  announceDailyGoalAchieved,
  announceMessage,
  announceMalaCompleted,
  announceMalaStarted
} from './accessibility-service.js';

// Load persisted theme BEFORE render
initGlobalErrorLogging();
loadTheme();
loadDisplayPreferences();

// DOM references
const tapArea = document.getElementById('tapArea');
const bellSound = document.getElementById('bellSound');
const timerEl = document.getElementById('sessionTimer');

// Initial render (timer intentionally NOT started)
initializeMantraLibrary().finally(() => {
  renderUI();
  subscribeToMantraAudio(() => renderUI());
  scheduleDailyReminder();
  initCloudSync();
});

function maybeInitAnalytics() {
  if (!state.analyticsEnabled) return;
  initAnalytics();
}

function handleJapaTap() {
  if (state.guideOpen) return;
  if (state.locked) return;

  if (!state.sessionActive) {
    maybeInitAnalytics();
    startSessionTimer(timerEl);
    announceMalaStarted();
    trackEvent('session_started', {
      mantra: state.mantra,
      mala_goal: state.malaGoal
    });
  }

  const result = incrementJapa(bellSound);
  if (result.malaCompleted) {
    markCloudDataDirty('mala_completed');
    announceMalaCompleted();
  }
  if (result.dailyGoalAchieved) {
    announceDailyGoalAchieved();
  }
  result.achievements?.forEach((achievement) => {
    announceMessage(`Achievement unlocked: ${achievement.title}`, { voice: true });
  });
}

/* ---------------------------
   Japa Control
---------------------------- */
tapArea.addEventListener('click', (event) => {
  if (!event.target.closest('#tapButton')) return;
  handleJapaTap();
});

tapArea.addEventListener('keydown', (event) => {
  if (!event.target.closest('#tapButton')) return;
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    handleJapaTap();
  }
});

/* ---------------------------
   Global Controls
---------------------------- */
document.addEventListener('click', (event) => {
  maybeInitAnalytics();
  const actionButton = event.target.closest('button');

  if (actionButton?.id === 'lockBtn') {
    state.locked = !state.locked;
    trackEvent('lock_toggled', { locked: state.locked });
    renderUI();
    return;
  }

  if (actionButton?.id === 'resetBtn') {
    const confirmed = confirm(
      'Reset current Naam Jap session?\n\n' +
      'Lifetime count will remain safe.'
    );

    if (!confirmed) return;

    resetSessionTimer(timerEl);
    resetSessionState();
    markCloudDataDirty('session_reset');
    trackEvent('session_reset');
    renderUI();
    return;
  }

  if (actionButton?.id === 'stopBtn') {
    if (state.malas <= 0 || state.beads !== 0) {
      return;
    }

    const completedMalas = state.malas;

    resetSessionTimer(timerEl);
    resetSessionState();
    markCloudDataDirty('session_stopped');

    trackEvent('session_stopped_after_mala', {
      completed_malas: completedMalas,
      mantra: state.mantra
    });
    renderUI();
  }
});
