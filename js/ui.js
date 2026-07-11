/**
 * ui.js
 * -------------------------------------------------
 * UI rendering only
 * No business logic
 */

import {
  state,
  persistState,
  setActiveView,
  setGuideDismissed,
  setAnalyticsEnabled,
  setLargeText,
  setSelectedMantraId,
  setLoopAudio,
  setPlaybackSpeed,
  setTranscriptLanguage,
  setScreenReaderMode,
  setVoiceAnnouncements,
  setHapticFeedback,
  setHighContrast,
  setReducedMotion,
  setFontSizeMode,
  setDyslexiaMode
} from './state.js';
import { getMantras, addMantra } from './mantra.js';
import { enrichMantraById, getMediaFallbackImage, getMantraById, getMantraByTitle, getMantraLibrary, reloadMantraLibrary } from './mantra-library.js';
import { getAllStats } from './stats.js';
import {
  getAchievementStatus,
  getCalendarDays,
  getProgressSnapshot,
  getSankalpGoals,
  saveSankalpGoals
} from './habit-service.js';
import {
  clearPendingJournalSession,
  getChartSeries,
  getDashboardMetrics,
  getHeatmapDays,
  getMonthlyReports,
  getPendingJournalSessionId,
  getPracticeSessions
} from './reporting-service.js';
import {
  getJournalEntries,
  getJournalEntryBySession,
  saveJournalEntry
} from './journal-service.js';
import { exportCSV, exportJSON, restoreBackupFile } from './export-service.js';
import {
  enableCloudSync,
  getCloudSyncMeta,
  getCloudSyncStatus,
  markCloudDataDirty,
  restoreFromCloud,
  syncNow
} from './cloud-sync-service.js';
import {
  getDailyReminder,
  requestReminderPermission,
  saveDailyReminder,
  scheduleDailyReminder
} from './notification-service.js';
import { toggleTheme } from './utils.js';
import { stopAndRecordSession } from './timer.js';
import { initAnalytics, trackEvent } from './analytics.js';
import {
  getMantraAudioState,
  pauseMantraAudio,
  playMantraAudio,
  replayMantraAudio,
  resumeMantraAudio,
  setMantraAudioLoop,
  setMantraAudioSpeed
} from './audio-service.js';
import {
  getActiveTranscriptIndex,
  getTranscriptLangAttribute,
  getTranscriptSegments
} from './transcript-engine.js';
import { announceMessage } from './accessibility-service.js';
import {
  getContentStatus,
  getContentValidationStatus,
  getFavoriteMantraIds,
  getBrokenContentAssets,
  getFestivalImage,
  getFestivalStatus,
  getRecentMantraIds,
  getTodaysQuote,
  getTodaysReflection,
  isFavoriteMantra,
  recordBrokenContentAsset,
  recordRecentMantra,
  checkContentUpdates,
  refreshContent,
  toggleFavoriteMantra
} from './content-service.js';
import { APP_VERSION, BUILD_VERSION, CURRENT_SPRINT } from './app-version.js';

const VIEWBOX = 240;
const RADIUS = 104;
const STROKE = 12;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const VIEWS = ['home', 'japa', 'learn', 'progress', 'settings'];

let lastGuideTrigger = null;
let lastAnnouncedTranscriptKey = '';
let autoModeEnabled = false;
let autoModeTimer = null;
let focusModeEnabled = false;

function escapeHTML(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function imageFallbackAttr(mantra) {
  const src = mantra?.image || '';
  const webp = src.replace(/\.(png|jpe?g|jfif)$/i, '.webp');
  const webpAttr = webp !== src ? ` data-webp-src="${escapeHTML(webp)}"` : '';
  return `data-fallback-src="${escapeHTML(mantra?.fallbackImage || getMediaFallbackImage())}"${webpAttr} sizes="(min-width: 768px) 360px, 82vw"`;
}

function imageAttrs(src, fallback, alt, className = '', sizes = '(min-width: 768px) 360px, 92vw') {
  const webp = String(src || '').replace(/\.(png|jpe?g|jfif)$/i, '.webp');
  const webpAttr = webp !== src ? ` data-webp-src="${escapeHTML(webp)}"` : '';
  return `
    class="${escapeHTML(className)}"
    src="${escapeHTML(src)}"
    data-fallback-src="${escapeHTML(fallback || getMediaFallbackImage())}"${webpAttr}
    alt="${escapeHTML(alt)}"
    loading="lazy"
    decoding="async"
    sizes="${escapeHTML(sizes)}"
  `;
}

function getStorageSummary() {
  try {
    let bytes = 0;
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      bytes += key.length + String(localStorage.getItem(key) || '').length;
    }
    return `${Math.round((bytes * 2) / 1024)} KB local data`;
  } catch {
    return 'Storage estimate unavailable';
  }
}

export function renderUI() {
  document.body.classList.toggle('is-guide-open', state.guideOpen);
  document.body.classList.toggle('is-focus-mode', focusModeEnabled);
  renderMainView();
  renderBottomNav();
  renderGuideModal();
  renderJournalModal();
  updatePriorityPreloads();
}

async function initializeAndRenderContent() {
  await reloadMantraLibrary();
  renderUI();
}

function renderMainView() {
  const main = document.getElementById('tapArea');
  if (!main) return;

  const view = VIEWS.includes(state.activeView) ? state.activeView : 'home';
  main.setAttribute('aria-label', `${viewLabel(view)} view`);
  main.innerHTML = `
    <div class="view-shell" data-view="${view}">
      ${renderView(view)}
    </div>
  `;

  wireViewEvents();
  wireMediaFallbacks();
  syncTranscriptViewport();
}

function wireMediaFallbacks() {
  document.querySelectorAll('img[data-fallback-src]').forEach((image) => {
    if (image.dataset.webpSrc && image.dataset.webpChecked !== 'true') {
      image.dataset.webpChecked = 'true';
      const probe = new Image();
      probe.onload = () => {
        image.src = image.dataset.webpSrc;
      };
      probe.src = image.dataset.webpSrc;
    }

    image.addEventListener('error', () => {
      if (image.dataset.fallbackApplied === 'true') return;
      image.dataset.fallbackApplied = 'true';
      recordBrokenContentAsset(image.currentSrc || image.src, image.alt || 'image');
      image.src = image.dataset.fallbackSrc || getMediaFallbackImage();
      image.classList.add('uses-placeholder-media');
    }, { once: true });
  });
}

function upsertPreload(id, href) {
  let link = document.getElementById(id);
  if (!href) {
    link?.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.id = id;
    link.rel = 'preload';
    link.as = 'image';
    document.head.appendChild(link);
  }
  link.href = href;
}

function updatePriorityPreloads() {
  const mantra = getMantraByTitle(state.mantra) || getMantraById(state.selectedMantraId);
  const festival = getFestivalStatus().upcoming || mantra?.contentMeta?.raw?.relatedContent?.festivals?.[0] || '';
  upsertPreload('preload-current-deity', mantra?.image || '');
  upsertPreload('preload-current-festival', getFestivalImage(festival));
}

function renderView(view) {
  if (view === 'japa') return renderJapaView();
  if (view === 'learn') return renderLearnView();
  if (view === 'progress') return renderProgressView();
  if (view === 'settings') return renderSettingsView();
  return renderHomeView();
}

function renderHomeView() {
  const progress = getProgressSnapshot();
  const quote = getTodaysQuote();
  const reflection = getTodaysReflection();
  const currentMantra = getMantraByTitle(state.mantra) || getMantraById(state.selectedMantraId);
  const favoriteMantras = getFavoriteMantraIds().map(getMantraById).filter(Boolean).slice(0, 3);
  const recentMantras = getRecentMantraIds().map(getMantraById).filter(Boolean).slice(0, 2);
  const festivalStatus = getFestivalStatus();
  const festival = festivalStatus.today || festivalStatus.upcoming;
  const festivalImage = festival?.imageUrl || getFestivalImage(festival);

  return `
    <section class="home-hero" aria-labelledby="homeTitle">
      <p class="section-kicker">Welcome back</p>
      <h2 id="homeTitle">Continue your japa with a quiet mind.</h2>
      <p class="home-mantra" lang="sa">${escapeHTML(state.mantra)}</p>
      <button id="continueJapaBtn" type="button" class="primary-action">
        Continue Japa
      </button>
    </section>

    <section class="metric-grid" aria-label="Today overview">
      <article class="metric-panel">
        <span class="metric-label">Current streak</span>
        <strong>${progress.streak.current} days</strong>
        <span class="metric-note">Longest streak: ${progress.streak.longest} days</span>
      </article>
      <article class="metric-panel">
        <span class="metric-label">Today's progress</span>
        <strong>${progress.dailyPercent}%</strong>
        <span class="metric-note">${progress.daily} of ${progress.goals.daily} malas completed</span>
      </article>
    </section>

    <section class="summary-strip" aria-label="Current session">
      <div>
        <span>Completed malas</span>
        <strong>${state.malas}</strong>
      </div>
      <div>
        <span>Lifetime beads</span>
        <strong>${state.lifetime}</strong>
      </div>
    </section>

    <section class="home-widgets" aria-label="Daily practice context">
      ${quote ? `
        <article class="content-widget">
          <span>Today's quote</span>
          <p>${escapeHTML(quote.quote)}</p>
          <small>${escapeHTML(quote.theme || 'Daily wisdom')}</small>
        </article>
      ` : ''}
      ${reflection ? `
        <article class="content-widget">
          <span>Today's reflection</span>
          <p>${escapeHTML(reflection.prompt)}</p>
          <small>${escapeHTML(reflection.theme || 'Reflection')}</small>
        </article>
      ` : ''}
      ${currentMantra ? `
        <article class="content-widget continue-widget">
          <span>Continue last practice</span>
          <p>${escapeHTML(currentMantra.title)}</p>
          <button type="button" class="secondary-action start-mantra-btn" data-mantra-id="${currentMantra.id}">Resume</button>
        </article>
      ` : ''}
      ${favoriteMantras.length ? `
        <article class="content-widget">
          <span>Favorite mantras</span>
          <div class="mini-link-list">
            ${favoriteMantras.map((mantra) => `<button type="button" class="learn-mantra-btn text-link" data-mantra-id="${mantra.id}">${escapeHTML(mantra.title)}</button>`).join('')}
          </div>
        </article>
      ` : ''}
      ${recentMantras.length ? `
        <article class="content-widget">
          <span>Continue learning</span>
          <div class="mini-link-list">
            ${recentMantras.map((mantra) => `<button type="button" class="learn-mantra-btn text-link" data-mantra-id="${mantra.id}">${escapeHTML(mantra.title)}</button>`).join('')}
          </div>
        </article>
        <article class="content-widget">
          <span>Recently practiced</span>
          <div class="mini-link-list">
            ${recentMantras.map((mantra) => `<button type="button" class="start-mantra-btn text-link" data-mantra-id="${mantra.id}">${escapeHTML(mantra.title)}</button>`).join('')}
          </div>
        </article>
        <article class="content-widget">
          <span>Recently learned</span>
          <div class="mini-link-list">
            ${recentMantras.map((mantra) => `<button type="button" class="learn-mantra-btn text-link" data-mantra-id="${mantra.id}">${escapeHTML(mantra.title)}</button>`).join('')}
          </div>
        </article>
      ` : ''}
      <article class="content-widget">
        <span>${festival?.isToday ? "Today's festival" : 'Upcoming festival'}</span>
        ${festivalImage ? `<img ${imageAttrs(festivalImage, getMediaFallbackImage(), `${festival?.title || 'Festival'} artwork`, 'widget-image', '(min-width: 768px) 320px, 92vw')} />` : ''}
        <p>${escapeHTML(festival?.title || 'Add festival calendar JSON to show upcoming observances.')}</p>
        ${festival ? `<small>${festival.isToday ? 'Observed today' : `${festival.daysRemaining} days remaining`} &middot; ${escapeHTML(festival.relatedDeity || 'Festival calendar')}</small>` : ''}
        ${festival?.description ? `<small>${escapeHTML(festival.description)}</small>` : ''}
        ${festival?.relatedMantraId ? `<button type="button" class="text-link learn-mantra-btn" data-mantra-id="${festival.relatedMantraId}">Learn related mantra</button>` : ''}
      </article>
    </section>
  `;
}

function renderJapaView() {
  const progress =
    CIRCUMFERENCE -
    (state.beads / state.malaGoal) * CIRCUMFERENCE;

  const tapStatus = state.locked
    ? 'Counter is locked. Unlock to continue counting.'
    : 'Tap or press Enter or Space to count one bead.';
  const tapButtonLabel = `${state.beads} of ${state.malaGoal}. ${state.mantra}. Mala ${state.malas}. ${tapStatus}`;
  const canStopSession = state.malas > 0 && state.beads === 0;
  const mantra = getMantraByTitle(state.mantra) || getMantraById(state.selectedMantraId);
  const progressPercent = Math.round((state.beads / state.malaGoal) * 100);
  const today = getProgressSnapshot().daily;
  const activeIndex = mantra ? getActiveTranscriptIndex(mantra, getMantraAudioState().currentTime) : 0;

  return `
    <section class="japa-layout" aria-labelledby="japaTitle">
      ${mantra ? `
        <img class="japa-artwork" src="${mantra.image}" ${imageFallbackAttr(mantra)} alt="${escapeHTML(mantra.deity)} devotional artwork" loading="lazy" decoding="async" width="640" height="720" />
      ` : ''}
      <div class="japa-copy">
        <p class="section-kicker">Japa counter</p>
        <h2 id="japaTitle" lang="sa">${escapeHTML(state.mantra)}</h2>
        <p>${state.locked ? 'Counting is locked.' : 'Tap, press Enter, or long press the mala circle.'}</p>
      </div>

      <div
        id="tapButton"
        role="button"
        tabindex="0"
        aria-disabled="${state.locked ? 'true' : 'false'}"
        aria-label="${escapeHTML(tapButtonLabel)}"
        class="tap-button"
      >
        <svg viewBox="0 0 ${VIEWBOX} ${VIEWBOX}" aria-hidden="true">
          <circle
            cx="${VIEWBOX / 2}"
            cy="${VIEWBOX / 2}"
            r="${RADIUS}"
            stroke="var(--ring-track)"
            stroke-width="${STROKE}"
            fill="none"
          />
          <circle
            cx="${VIEWBOX / 2}"
            cy="${VIEWBOX / 2}"
            r="${RADIUS}"
            stroke="var(--ring-progress)"
            stroke-width="${STROKE}"
            fill="none"
            stroke-linecap="round"
            stroke-dasharray="${CIRCUMFERENCE}"
            stroke-dashoffset="${progress}"
          />
        </svg>

        <div class="tap-button-content">
          <span class="bead-count">${state.beads}</span>
          <span class="bead-goal">of ${state.malaGoal}</span>
          <span class="mala-count">Mala ${state.malas}</span>
        </div>

        <div class="sr-only" aria-live="polite">
          Beads ${state.beads} of ${state.malaGoal}. Mala count ${state.malas}. ${tapStatus}
        </div>
      </div>

      <div class="control-stack" aria-label="Japa controls">
        <div class="soft-progress" aria-label="Current mala progress ${progressPercent}%">
          <span style="width: ${progressPercent}%"></span>
        </div>
        <div class="japa-session-meta" aria-label="Session details">
          <span>Remaining beads <strong>${Math.max(0, state.malaGoal - state.beads)}</strong></span>
          <span>Current mala <strong>${state.malas}</strong></span>
          <span>Today <strong>${today}</strong></span>
        </div>
        <div class="session-summary" aria-label="Session summary">
          <span>Timer <strong id="japaTimerMirror">${document.getElementById('sessionTimer')?.textContent?.replace('Session:', '').trim() || '00:00:00'}</strong></span>
          <span>Goal <strong>${state.malaGoal} beads</strong></span>
          <span>Audio <strong>${mantra?.audio ? 'Available' : 'Pending'}</strong></span>
        </div>
        ${mantra ? `
          <ol class="japa-caption" aria-label="Caption mode">
            ${renderTranscriptSegments(mantra, activeIndex)}
          </ol>
        ` : ''}
        ${renderPracticeSelectors()}
        <div class="button-row">
          <button id="lockBtn" type="button" class="secondary-action" aria-pressed="${state.locked ? 'true' : 'false'}">
            ${state.locked ? 'Unlock' : 'Lock'}
          </button>
          <button id="resetBtn" type="button" class="secondary-action">
            Reset
          </button>
        </div>
        <div class="button-row">
          <button id="autoModeBtn" type="button" class="secondary-action" aria-pressed="${autoModeEnabled ? 'true' : 'false'}">
            ${autoModeEnabled ? 'Stop Auto Mode' : 'Auto Mode'}
          </button>
          <button id="japaAudioBtn" type="button" class="secondary-action audio-play-btn" data-mantra-id="${mantra?.id || ''}" ${mantra?.audio ? '' : 'disabled'}>
            Play Audio
          </button>
        </div>
        <button id="focusModeBtn" type="button" class="secondary-action" aria-pressed="${focusModeEnabled ? 'true' : 'false'}">
          ${focusModeEnabled ? 'Exit Focus Mode' : 'Focus Mode'}
        </button>
        <button id="stopBtn" type="button" class="subtle-action" ${canStopSession ? '' : 'disabled'}>
          Stop After Mala
        </button>
      </div>
    </section>
  `;
}

function renderPracticeSelectors() {
  const mantras = getMantras();

  return `
    <div class="field-group">
      <label for="mantraSelect">Mantra</label>
      <select id="mantraSelect" aria-label="Select mantra">
        ${mantras.map(m =>
          `<option ${m === state.mantra ? 'selected' : ''}>${escapeHTML(m)}</option>`
        ).join('')}
        <option value="__custom">+ Add Custom Mantra</option>
      </select>
    </div>

    <div class="field-group">
      <label for="malaGoalSelect">Mala goal</label>
      <select id="malaGoalSelect" aria-label="Select mala bead target">
        ${[11, 21, 54, 108].map(n =>
          `<option value="${n}" ${n === state.malaGoal ? 'selected' : ''}>${n} beads</option>`
        ).join('')}
      </select>
    </div>
  `;
}

function renderLearnView() {
  const selectedMantra = getMantraById(state.selectedMantraId);
  if (selectedMantra) {
    return renderMantraDetailView(selectedMantra);
  }

  const mantras = getMantraLibrary();
  const query = localStorage.getItem('mantraSearch') || '';
  const filter = localStorage.getItem('mantraFilter') || 'all';
  const filterOptions = getFilterOptions(mantras);
  const visibleMantras = filterMantras(mantras, query, filter);

  return `
    <section class="library-view" aria-labelledby="learnTitle">
      <div class="library-heading">
        <p class="section-kicker">Mantra Library</p>
        <h2 id="learnTitle">Choose a mantra to learn or chant.</h2>
        <p>Browse devotional context, pronunciation, meaning, and offline audio before starting japa.</p>
      </div>
      <div class="library-tools" role="search">
        <label class="field-group" for="mantraSearchInput">
          <span>Search mantras</span>
          <input id="mantraSearchInput" type="search" value="${escapeHTML(query)}" placeholder="Title, deity, benefit, tag" autocomplete="off" />
        </label>
        <div class="segmented-control" aria-label="Mantra filters">
          ${filterOptions.map((item) => `
            <button type="button" class="filter-btn" data-filter="${item}" aria-pressed="${filter === item ? 'true' : 'false'}">${filterLabel(item)}</button>
          `).join('')}
        </div>
      </div>

      <div class="mantra-grid">
        ${visibleMantras.length ? visibleMantras.map(renderMantraCard).join('') : '<p class="empty-state">No mantras match this search.</p>'}
      </div>
    </section>
  `;
}

function filterLabel(value) {
  return { all: 'All', recent: 'Recent', favorites: 'Favorites' }[value] || 'All';
}

function getFilterOptions(mantras) {
  const categories = [...new Set(mantras.map((mantra) => mantra.contentMeta?.category).filter(Boolean))].sort();
  return ['all', 'recent', 'favorites', ...categories].slice(0, 12);
}

function filterMantras(mantras, query, filter) {
  const favorites = getFavoriteMantraIds();
  const recent = getRecentMantraIds();
  const normalized = String(query || '').trim().toLowerCase();
  return mantras.filter((mantra) => {
    if (filter === 'favorites' && !favorites.includes(mantra.id)) return false;
    if (filter === 'recent' && !recent.includes(mantra.id)) return false;
    if (!['all', 'recent', 'favorites'].includes(filter) && mantra.contentMeta?.category !== filter) return false;
    if (!normalized) return true;
    const haystack = [
      mantra.title,
      mantra.deity,
      mantra.meaning,
      mantra.contentMeta?.category,
      mantra.contentMeta?.difficulty?.label,
      ...(mantra.benefits || []),
      ...(mantra.contentMeta?.tags || [])
    ].join(' ').toLowerCase();
    return haystack.includes(normalized);
  });
}

function highlightMatch(value, query) {
  const text = escapeHTML(value || '');
  const normalized = String(query || '').trim();
  if (!normalized) return text;
  const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.replace(new RegExp(`(${escaped})`, 'ig'), '<mark>$1</mark>');
}

function renderMantraCard(mantra) {
  const favorite = isFavoriteMantra(mantra.id);
  const query = localStorage.getItem('mantraSearch') || '';
  return `
    <article class="mantra-card">
      <img
        src="${mantra.image}"
        ${imageFallbackAttr(mantra)}
        alt="${escapeHTML(mantra.deity)} devotional artwork"
        loading="lazy"
        decoding="async"
        width="640"
        height="720"
      />
      <div class="mantra-card-body">
        <p class="section-kicker">${escapeHTML(mantra.deity)}</p>
        <h3>${highlightMatch(mantra.title, query)}</h3>
        <p>${highlightMatch(mantra.shortDescription, query)}</p>
        <ul aria-label="${escapeHTML(mantra.title)} benefits">
          ${mantra.benefits.map((benefit) => `<li>${escapeHTML(benefit)}</li>`).join('')}
        </ul>
        <div class="mantra-tags">
          ${(mantra.contentMeta?.tags || []).slice(0, 3).map((tag) => `<span>${escapeHTML(tag)}</span>`).join('')}
        </div>
        <div class="card-actions">
          <button type="button" class="primary-action start-mantra-btn" data-mantra-id="${mantra.id}">
            Start Japa
          </button>
          <button type="button" class="secondary-action learn-mantra-btn" data-mantra-id="${mantra.id}">
            Learn
          </button>
          <button type="button" class="icon-action favorite-mantra-btn" data-mantra-id="${mantra.id}" aria-pressed="${favorite ? 'true' : 'false'}" aria-label="${favorite ? 'Remove from favorites' : 'Add to favorites'}">
            ${favorite ? 'Saved' : 'Favorite'}
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderTranscriptSegments(mantra, activeIndex) {
  return getTranscriptSegments(mantra, state.transcriptLanguage).map((segment) => `
    <li
      class="transcript-line ${segment.index === activeIndex ? 'is-active' : ''}"
      data-transcript-index="${segment.index}"
      aria-current="${segment.index === activeIndex ? 'true' : 'false'}"
    >
      <span>${escapeHTML(segment.text)}</span>
    </li>
  `).join('');
}

function languageLabel(language) {
  return {
    sanskrit: 'Sanskrit',
    hindi: 'Hindi',
    english: 'English'
  }[language] || 'Sanskrit';
}

function renderMantraDetailView(mantra) {
  const audioState = getMantraAudioState();
  const isCurrent = audioState.currentMantraId === mantra.id;
  const isPlaying = isCurrent && audioState.status === 'playing';
  const isPaused = isCurrent && audioState.status === 'paused';
  const activeIndex = isCurrent ? getActiveTranscriptIndex(mantra, audioState.currentTime) : 0;
  const hasAudio = Boolean(mantra.audio);
  const meta = mantra.contentMeta || {};
  const raw = meta.raw || {};
  const learn = meta.learn || {};
  const related = getMantraLibrary()
    .filter((item) => item.id !== mantra.id && (item.deity === mantra.deity || item.contentMeta?.category === meta.category))
    .slice(0, 3);
  const favorite = isFavoriteMantra(mantra.id);

  return `
    <article class="mantra-detail" aria-labelledby="detailTitle">
      <button id="backToLibraryBtn" type="button" class="back-button">
        Back to Library
      </button>

      <div class="detail-hero">
        <img
          src="${mantra.image}"
          ${imageFallbackAttr(mantra)}
          alt="${escapeHTML(mantra.deity)} devotional artwork"
          loading="lazy"
          decoding="async"
          width="640"
          height="720"
        />
        <div>
          <p class="section-kicker">${escapeHTML(mantra.deity)}</p>
          <h2 id="detailTitle">${escapeHTML(mantra.title)}</h2>
          <p>${escapeHTML(mantra.shortDescription)}</p>
          <div class="metadata-strip" aria-label="Mantra metadata">
            <span>Category: ${escapeHTML(meta.category || 'General')}</span>
            <span>Deity: ${escapeHTML(mantra.deity)}</span>
            <span>Difficulty: ${escapeHTML(meta.difficulty?.label || 'Open')}</span>
            <span>Content: ${escapeHTML(meta.contentVersion || getContentStatus().version)}</span>
          </div>
          <button type="button" class="primary-action start-mantra-btn" data-mantra-id="${mantra.id}">
            Start Japa
          </button>
          <div class="detail-actions">
            <button type="button" class="secondary-action favorite-mantra-btn" data-mantra-id="${mantra.id}" aria-pressed="${favorite ? 'true' : 'false'}">${favorite ? 'Saved Favorite' : 'Favorite'}</button>
            <button type="button" class="secondary-action share-mantra-btn" data-mantra-id="${mantra.id}">Share</button>
          </div>
        </div>
      </div>

      <section class="transcript-panel" aria-labelledby="transcriptTitle">
        <div class="transcript-heading">
          <div>
            <p class="section-kicker">Transcript</p>
            <h3 id="transcriptTitle">Synchronized chanting text</h3>
          </div>
          <div class="field-group compact-field">
            <label for="transcriptLanguageSelect">Language</label>
            <select id="transcriptLanguageSelect">
              ${['sanskrit', 'hindi', 'english'].map((language) => `
                <option value="${language}" ${language === state.transcriptLanguage ? 'selected' : ''}>${languageLabel(language)}</option>
              `).join('')}
            </select>
          </div>
        </div>

        <ol
          id="karaokeTranscript"
          class="karaoke-transcript"
          lang="${getTranscriptLangAttribute(state.transcriptLanguage)}"
          aria-label="${languageLabel(state.transcriptLanguage)} synchronized transcript"
        >
          ${renderTranscriptSegments(mantra, activeIndex)}
        </ol>

        <div class="transcript-reference" aria-label="All language variants">
          <div>
            <span>Sanskrit</span>
            <strong lang="sa">${escapeHTML(mantra.transcript.sanskrit)}</strong>
          </div>
          <div>
            <span>Hindi transliteration</span>
            <strong lang="hi">${escapeHTML(mantra.transcript.hindi)}</strong>
          </div>
          <div>
            <span>English transliteration</span>
            <strong lang="en">${escapeHTML(mantra.transcript.english)}</strong>
          </div>
        </div>

        <div class="meaning-block">
          <span>Meaning</span>
          <p>${escapeHTML(mantra.meaning)}</p>
        </div>
      </section>

      <section class="learning-sections" aria-label="Learning sections">
        ${renderLearningBlock('Benefits', mantra.benefits)}
        ${renderLearningBlock('Best time', meta.bestTime)}
        ${renderLearningBlock('Recommended counts', (meta.recommendedCounts || []).map(String))}
        ${renderLearningText('Origin', learn.origin)}
        ${renderLearningText('Scriptural reference', learn.scripturalReference)}
        ${renderLearningText('Pronunciation', learn.pronunciationTips)}
        ${renderLearningText('How to practice', learn.howToPractice)}
        ${renderLearningText('Accessibility summary', meta.accessibility?.screenReaderSummary || meta.accessibility?.simpleMeaning)}
        ${renderLearningText('SEO description', raw.seo?.description)}
        ${related.length ? `
          <article>
            <h3>Related mantras</h3>
            <div class="mini-link-list">
              ${related.map((item) => `<button type="button" class="learn-mantra-btn text-link" data-mantra-id="${item.id}">${escapeHTML(item.title)}</button>`).join('')}
            </div>
          </article>
        ` : ''}
        <article>
          <h3>Offline status</h3>
          <p>${mantra.audio ? 'Audio fallback is available offline after cache install.' : 'Transcript and metadata are available; real audio is pending.'}</p>
        </article>
      </section>

      <section class="audio-panel" aria-labelledby="audioTitle">
        <div>
          <p class="section-kicker">Audio</p>
          <h3 id="audioTitle">Chanting playback</h3>
          <p id="audioStatus" aria-live="polite">
            ${!hasAudio ? 'Audio asset pending' : isPlaying ? 'Playing' : isPaused ? 'Paused' : 'Ready'}
          </p>
        </div>
        <div class="audio-actions">
          <button type="button" class="secondary-action audio-play-btn" data-mantra-id="${mantra.id}" ${hasAudio ? '' : 'disabled'}>
            Play
          </button>
          <button type="button" class="secondary-action audio-pause-btn" data-mantra-id="${mantra.id}" ${isPlaying ? '' : 'disabled'}>
            Pause
          </button>
          <button type="button" class="secondary-action audio-resume-btn" data-mantra-id="${mantra.id}" ${isPaused && hasAudio ? '' : 'disabled'}>
            Resume
          </button>
          <button type="button" class="secondary-action audio-replay-btn" data-mantra-id="${mantra.id}" ${hasAudio ? '' : 'disabled'}>
            Replay
          </button>
        </div>
        <div class="audio-preferences">
          <button id="loopAudioBtn" type="button" class="settings-row compact-row" aria-pressed="${state.loopAudio ? 'true' : 'false'}">
            <span>
              <strong>Loop mode</strong>
              <small>${state.loopAudio ? 'Audio repeats continuously' : 'Audio plays once'}</small>
            </span>
            <span class="switch" aria-hidden="true" data-on="${state.loopAudio ? 'true' : 'false'}"></span>
          </button>
          <div class="field-group">
            <label for="playbackSpeedSelect">Playback speed</label>
            <select id="playbackSpeedSelect">
              ${[0.75, 1, 1.25, 1.5].map((speed) => `
                <option value="${speed}" ${speed === state.playbackSpeed ? 'selected' : ''}>${speed}x</option>
              `).join('')}
            </select>
          </div>
        </div>
      </section>
    </article>
  `;
}

function renderLearningText(title, value) {
  if (!value) return '';
  return `<article><h3>${escapeHTML(title)}</h3><p>${escapeHTML(value)}</p></article>`;
}

function renderLearningBlock(title, items = []) {
  if (!items.length) return '';
  return `
    <article>
      <h3>${escapeHTML(title)}</h3>
      <ul>${items.map((item) => `<li>${escapeHTML(item)}</li>`).join('')}</ul>
    </article>
  `;
}

function renderProgressView() {
  const stats = getAllStats();
  const progress = getProgressSnapshot();
  const goals = getSankalpGoals();
  const dashboard = getDashboardMetrics();

  return `
    <section class="text-panel" aria-labelledby="progressTitle">
      <p class="section-kicker">Progress</p>
      <h2 id="progressTitle">Practice dashboard</h2>

      <details class="progress-card" open>
        <summary>Overview</summary>
        <section class="dashboard-grid" aria-label="Long-term practice totals">
          ${renderDashboardMetric('Total chants', dashboard.totalChants)}
          ${renderDashboardMetric('Total malas', dashboard.totalMalas)}
          ${renderDashboardMetric('Total sessions', dashboard.totalSessions)}
          ${renderDashboardMetric('Practice hours', formatHours(dashboard.totalPracticeMs))}
          ${renderDashboardMetric('Current streak', `${dashboard.currentStreak} days`)}
          ${renderDashboardMetric('Longest streak', `${dashboard.longestStreak} days`)}
        </section>
      </details>

      <details class="progress-card" open>
        <summary>Practice</summary>
        <section class="chart-panel" aria-labelledby="chartTitle">
          <h3 id="chartTitle">Daily malas</h3>
          ${renderBarChart()}
        </section>

        <section class="calendar-panel" aria-labelledby="heatmapTitle">
          <h3 id="heatmapTitle">Practice heatmap</h3>
          <div class="heatmap-grid" aria-label="Last 84 days">
            ${renderPracticeHeatmap()}
          </div>
        </section>

        <section class="monthly-panel" aria-labelledby="monthlyTitle">
          <h3 id="monthlyTitle">Monthly reports</h3>
          <div class="monthly-list">
            ${renderMonthlyReports()}
          </div>
        </section>
      </details>

      <details class="progress-card">
        <summary>Backup</summary>
        <section class="export-panel" aria-labelledby="exportTitle">
          <div>
            <h3 id="exportTitle">Export and backup</h3>
            <p>Download your local practice data or restore a previous JSON backup.</p>
          </div>
          <div class="export-actions">
            <button id="exportJsonBtn" type="button" class="secondary-action">Export JSON</button>
            <button id="exportCsvBtn" type="button" class="secondary-action">Export CSV</button>
            <label class="secondary-action file-action" for="backupRestoreInput">Restore Backup</label>
            <input id="backupRestoreInput" class="sr-only" type="file" accept="application/json,.json" />
          </div>
        </section>
      </details>

      <details class="progress-card">
        <summary>Journal</summary>
        <section class="journal-panel" aria-labelledby="journalTitle">
          <div>
            <h3 id="journalTitle">Spiritual journal</h3>
            <p>Reflect on mood, notes, and insights after practice.</p>
          </div>
          <div class="journal-list">
            ${renderJournalEntries()}
          </div>
        </section>
      </details>

      <details class="progress-card">
        <summary>Goals</summary>
        <h3 class="section-heading">Sankalp goals</h3>

        <form id="sankalpGoalsForm" class="sankalp-form" aria-label="Sankalp goals">
          <div class="field-group">
            <label for="dailyGoalInput">Daily malas</label>
            <input id="dailyGoalInput" name="daily" type="number" min="1" step="1" value="${goals.daily}" />
          </div>
          <div class="field-group">
            <label for="weeklyGoalInput">Weekly malas</label>
            <input id="weeklyGoalInput" name="weekly" type="number" min="1" step="1" value="${goals.weekly}" />
          </div>
          <div class="field-group">
            <label for="monthlyGoalInput">Monthly malas</label>
            <input id="monthlyGoalInput" name="monthly" type="number" min="1" step="1" value="${goals.monthly}" />
          </div>
          <button type="submit" class="primary-action">Save Sankalp</button>
        </form>

        <div class="goal-list" aria-label="Goal progress">
          ${renderGoalProgress('Daily', progress.daily, progress.goals.daily, progress.dailyPercent)}
          ${renderGoalProgress('Weekly', progress.weekly, progress.goals.weekly, progress.weeklyPercent)}
          ${renderGoalProgress('Monthly', progress.monthly, progress.goals.monthly, progress.monthlyPercent)}
        </div>
      </details>

      <details class="progress-card">
        <summary>Analytics</summary>
        <div class="summary-strip progress-summary" aria-label="Lifetime progress">
          <div>
            <span>Lifetime beads</span>
            <strong>${state.lifetime}</strong>
          </div>
          <div>
            <span>Total malas</span>
            <strong>${progress.totalMalas}</strong>
          </div>
          <div>
            <span>Current streak</span>
            <strong>${progress.streak.current}</strong>
          </div>
          <div>
            <span>Longest streak</span>
            <strong>${progress.streak.longest}</strong>
          </div>
        </div>
      </details>

      <details class="progress-card">
        <summary>Achievements</summary>
        <section class="calendar-panel" aria-labelledby="calendarTitle">
          <h3 id="calendarTitle">Daily practice calendar</h3>
          <div class="calendar-grid" aria-label="Last 35 days">
            ${renderPracticeCalendar()}
          </div>
        </section>

        <section class="achievement-panel" aria-labelledby="achievementTitle">
          <h3 id="achievementTitle">Achievements</h3>
          <div class="achievement-list">
            ${renderAchievements()}
          </div>
        </section>
      </details>

      <div class="stats-list" id="statsPanel">
        ${renderStats(stats)}
      </div>
    </section>
  `;
}

function renderGoalProgress(label, value, target, percent) {
  return `
    <article class="goal-row">
      <div>
        <h3>${label}</h3>
        <p>${value} of ${target} malas</p>
      </div>
      <div class="progress-meter" aria-label="${label} progress ${percent}%">
        <span style="width: ${percent}%"></span>
      </div>
      <strong>${percent}%</strong>
    </article>
  `;
}

function renderDashboardMetric(label, value) {
  return `
    <article class="dashboard-metric">
      <span>${escapeHTML(label)}</span>
      <strong>${escapeHTML(value)}</strong>
    </article>
  `;
}

function renderBarChart() {
  const series = getChartSeries();
  const max = Math.max(1, ...series.map((item) => item.value));

  return `
    <div class="bar-chart" role="img" aria-label="Daily mala completion bar chart for the last 14 days">
      ${series.map((item) => {
        const height = Math.max(6, Math.round((item.value / max) * 100));
        return `
          <div class="bar-column">
            <span class="bar-value" style="height: ${height}%"></span>
            <small>${escapeHTML(item.label)}</small>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderPracticeHeatmap() {
  return getHeatmapDays().map((day) => {
    const level = Math.min(4, Number(day.malas || 0));
    return `
      <time
        class="heatmap-day"
        data-level="${level}"
        datetime="${day.key}"
        title="${day.key}: ${day.malas} malas"
        aria-label="${day.key}: ${day.malas} malas"
      ></time>
    `;
  }).join('');
}

function renderMonthlyReports() {
  const reports = getMonthlyReports();
  if (!reports.length) {
    return `<p class="empty-state">No monthly reports yet.</p>`;
  }

  return reports.slice(0, 6).map((report) => `
    <article class="monthly-row">
      <div>
        <h4>${escapeHTML(report.month)}</h4>
        <p>${report.malas} malas · ${report.sessions} sessions</p>
      </div>
      <strong>${formatHours(report.durationMs)}</strong>
    </article>
  `).join('');
}

function renderJournalEntries() {
  const journals = getJournalEntries();
  const sessions = getPracticeSessions();
  if (!journals.length) {
    return `<p class="empty-state">No journal reflections yet.</p>`;
  }

  return journals.slice(0, 5).map((entry) => {
    const session = sessions.find((item) => item.id === entry.sessionId);
    return `
      <article class="journal-row">
        <div>
          <h4>${escapeHTML(entry.mood)}</h4>
          <p>${escapeHTML(session?.date || entry.createdAt.slice(0, 10))} · ${escapeHTML(session?.mantra || 'Practice')}</p>
        </div>
        <p>${escapeHTML(entry.reflections || entry.notes || 'Reflection saved.')}</p>
      </article>
    `;
  }).join('');
}

function renderPracticeCalendar() {
  return getCalendarDays().map((day) => `
    <time
      class="calendar-day ${day.malas ? 'has-practice' : ''} ${day.isToday ? 'is-today' : ''}"
      datetime="${day.key}"
      aria-label="${day.key}: ${day.malas} malas"
      title="${day.key}: ${day.malas} malas"
    >
      <span>${day.label}</span>
      <small>${day.malas || ''}</small>
    </time>
  `).join('');
}

function renderAchievements() {
  return getAchievementStatus().map((achievement) => `
    <article class="achievement-row ${achievement.unlockedAt ? 'is-unlocked' : ''}">
      <div>
        <h3>${escapeHTML(achievement.title)}</h3>
        <p>${achievement.unlockedAt ? 'Unlocked' : `${achievement.value} of ${achievement.target}`}</p>
      </div>
      <strong>${achievement.unlockedAt ? 'Done' : `${achievement.percent}%`}</strong>
    </article>
  `).join('');
}

function renderSettingsView() {
  const isDark = document.documentElement.classList.contains('dark');
  const reminder = getDailyReminder();
  const syncStatus = getCloudSyncStatus();
  const syncMeta = getCloudSyncMeta();
  const contentStatus = getContentStatus();
  const validation = getContentValidationStatus();
  const brokenAssets = getBrokenContentAssets();

  return `
    <section class="text-panel" aria-labelledby="settingsTitle">
      <p class="section-kicker">Settings</p>
      <h2 id="settingsTitle">Display and privacy</h2>
      <div class="settings-list">
        <section class="sync-panel" aria-labelledby="syncTitle">
          <div>
            <h3 id="syncTitle">Account and cloud sync</h3>
            <p><strong>${escapeHTML(syncStatusLabel(syncStatus.state))}</strong> &middot; ${escapeHTML(syncStatus.message || 'Cloud sync status unavailable.')}</p>
            <small>${syncMeta.uid ? `Anonymous account: ${syncMeta.uid}` : 'No cloud account connected'}</small>
            <small>Last sync: ${escapeHTML(formatSyncTime(syncStatus.lastSyncedAt || syncMeta.lastSyncedAt))}</small>
          </div>
          <div class="sync-actions">
            <button id="enableCloudSyncBtn" type="button" class="secondary-action" ${syncStatus.state === 'not_configured' ? 'disabled' : ''}>
              ${syncMeta.enabled ? 'Reconnect Sync' : 'Enable Cloud Sync'}
            </button>
            <button id="syncNowBtn" type="button" class="secondary-action" ${syncMeta.enabled ? '' : 'disabled'}>
              Force Sync
            </button>
            <button id="restoreCloudBtn" type="button" class="secondary-action" ${syncMeta.enabled ? '' : 'disabled'}>
              Restore From Cloud
            </button>
          </div>
        </section>
        <section class="sync-panel" aria-labelledby="contentStatusTitle">
          <div>
            <h3 id="contentStatusTitle">Content and offline assets</h3>
            <p><strong>${escapeHTML(contentStatus.status)}</strong> &middot; Version ${escapeHTML(contentStatus.version)}</p>
            <small>Last content update: ${escapeHTML(formatSyncTime(contentStatus.lastUpdated || contentStatus.cachedAt))}</small>
            <small>Mantra JSON: ${contentStatus.mantraCount} files cached</small>
            <small>Quotes: ${contentStatus.quoteCount} &middot; Reflections: ${contentStatus.reflectionCount}</small>
            <small>Festivals: ${contentStatus.festivalCount} calendar entries</small>
            <small>Downloaded audio: ${getMantraLibrary().filter((mantra) => mantra.audio).length} fallback files</small>
            <small>Downloaded images: ${new Set(getMantraLibrary().map((mantra) => mantra.image)).size} local assets</small>
            <small>Storage summary: ${escapeHTML(getStorageSummary())}</small>
            <small>Validation: ${validation.errors.length} errors &middot; ${validation.warnings.length} warnings</small>
            <small>Broken assets detected: ${brokenAssets.length}</small>
            ${brokenAssets[0] ? `<small>Latest asset fallback: ${escapeHTML(brokenAssets[0].context || brokenAssets[0].src)}</small>` : ''}
          </div>
          <div class="sync-actions">
            <button id="checkContentUpdatesBtn" type="button" class="secondary-action">Check Updates</button>
            <button id="refreshContentBtn" type="button" class="secondary-action">Refresh Content</button>
          </div>
        </section>
        <section class="sync-panel" aria-labelledby="appStatusTitle">
          <div>
            <h3 id="appStatusTitle">Application status</h3>
            <p><strong>${escapeHTML(APP_VERSION)}</strong> &middot; ${escapeHTML(CURRENT_SPRINT)}</p>
            <small>Build: ${escapeHTML(BUILD_VERSION)}</small>
            <small>Firebase: ${syncMeta.enabled ? 'Connected' : 'Available when enabled'}</small>
            <small>Offline: ${navigator.onLine ? 'Online now' : 'Offline now'}</small>
            <small>Last sync: ${escapeHTML(formatSyncTime(syncStatus.lastSyncedAt || syncMeta.lastSyncedAt))}</small>
          </div>
        </section>
        <button id="themeBtn" type="button" class="settings-row" aria-pressed="${isDark ? 'true' : 'false'}">
          <span>
            <strong>Dark mode</strong>
            <small>${isDark ? 'Night palette is active' : 'Day palette is active'}</small>
          </span>
          <span class="switch" aria-hidden="true" data-on="${isDark ? 'true' : 'false'}"></span>
        </button>
        <button id="largeTextBtn" type="button" class="settings-row" aria-pressed="${state.largeText ? 'true' : 'false'}">
          <span>
            <strong>Legacy large text</strong>
            <small>${state.largeText ? 'Large text compatibility flag is active' : 'Use font size below for new reading modes'}</small>
          </span>
          <span class="switch" aria-hidden="true" data-on="${state.largeText ? 'true' : 'false'}"></span>
        </button>
        <div class="settings-row settings-field">
          <span>
            <strong>Font size</strong>
            <small>Choose the reading scale for transcripts and controls</small>
          </span>
          <select id="fontSizeModeSelect" aria-label="Font size">
            ${['normal', 'large', 'extra-large'].map((mode) => `
              <option value="${mode}" ${mode === state.fontSizeMode ? 'selected' : ''}>${fontSizeLabel(mode)}</option>
            `).join('')}
          </select>
        </div>
        ${renderPreferenceToggle('screenReaderModeBtn', 'Screen reader mode', 'Simplifies transcript presentation for assistive technology', state.screenReaderMode)}
        ${renderPreferenceToggle('voiceAnnouncementsBtn', 'Voice announcements', 'Speak mala guidance and milestones aloud', state.voiceAnnouncements)}
        ${renderPreferenceToggle('hapticFeedbackBtn', 'Haptic feedback', 'Use vibration for beads and milestones when supported', state.hapticFeedback)}
        ${renderPreferenceToggle('highContrastBtn', 'High contrast mode', 'Increase contrast for text, controls, and transcript highlighting', state.highContrast)}
        ${renderPreferenceToggle('reducedMotionBtn', 'Reduced motion mode', 'Disable non-essential motion and smooth transcript scrolling', state.reducedMotion)}
        ${renderPreferenceToggle('dyslexiaModeBtn', 'Dyslexia-friendly mode', 'Use a more readable font stack and extra spacing', state.dyslexiaMode)}
        <form id="dailyReminderForm" class="reminder-form" aria-label="Daily reminder">
          <div>
            <strong>Daily reminder</strong>
            <small>Browser notifications work after permission is granted</small>
          </div>
          <label class="checkbox-row inline-checkbox" for="dailyReminderEnabled">
            <input id="dailyReminderEnabled" name="enabled" type="checkbox" ${reminder.enabled ? 'checked' : ''} />
            <span>Enable reminder</span>
          </label>
          <div class="field-group">
            <label for="dailyReminderTime">Reminder time</label>
            <input id="dailyReminderTime" name="time" type="time" value="${escapeHTML(reminder.time)}" />
          </div>
          <button type="submit" class="secondary-action">Save Reminder</button>
        </form>
        <label class="settings-row checkbox-row" for="analyticsOptInSetting">
          <span>
            <strong>Anonymous analytics</strong>
            <small>Optional Google Analytics usage insights</small>
          </span>
          <input id="analyticsOptInSetting" type="checkbox" ${state.analyticsEnabled ? 'checked' : ''} />
        </label>
        <button id="guideBtn" type="button" class="secondary-action">Open User Guide</button>
      </div>
    </section>
  `;
}

function renderPreferenceToggle(id, title, description, enabled) {
  return `
    <button id="${id}" type="button" class="settings-row" aria-pressed="${enabled ? 'true' : 'false'}">
      <span>
        <strong>${escapeHTML(title)}</strong>
        <small>${escapeHTML(description)}</small>
      </span>
      <span class="switch" aria-hidden="true" data-on="${enabled ? 'true' : 'false'}"></span>
    </button>
  `;
}

function fontSizeLabel(mode) {
  return {
    normal: 'Normal',
    large: 'Large',
    'extra-large': 'Extra Large'
  }[mode] || 'Normal';
}

function syncStatusLabel(state) {
  return {
    not_connected: 'Not Connected',
    not_configured: 'Not Connected',
    syncing: 'Syncing',
    synced: 'Synced',
    offline: 'Offline',
    sync_error: 'Sync Error'
  }[state] || 'Not Connected';
}

function formatSyncTime(value) {
  if (!value) return 'Never';
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return 'Unknown';
  return new Date(time).toLocaleString();
}

function renderBottomNav() {
  const nav = document.getElementById('controls');
  if (!nav) return;

  nav.innerHTML = VIEWS.map(view => `
    <button
      type="button"
      class="nav-item"
      data-view="${view}"
      aria-current="${state.activeView === view ? 'page' : 'false'}"
      aria-label="${viewLabel(view)}"
    >
      <span class="nav-icon" aria-hidden="true">${viewIcon(view)}</span>
      <span>${viewLabel(view)}</span>
    </button>
  `).join('');

  nav.querySelectorAll('[data-view]').forEach((button) => {
    button.addEventListener('click', () => {
      const nextView = button.dataset.view;
      if (!nextView || nextView === state.activeView) return;
      setActiveView(nextView);
      trackEvent('view_changed', { view: nextView });
      renderUI();
    });
  });
}

function viewLabel(view) {
  return {
    home: 'Home',
    japa: 'Japa',
    learn: 'Learn',
    progress: 'Progress',
    settings: 'Settings'
  }[view] || 'Home';
}

function viewIcon(view) {
  return {
    home: '⌂',
    japa: '●',
    learn: 'ॐ',
    progress: '↗',
    settings: '⚙'
  }[view] || '⌂';
}

function wireViewEvents() {
  document.getElementById('continueJapaBtn')?.addEventListener('click', () => {
    setActiveView('japa');
    trackEvent('continue_japa_clicked');
    renderUI();
    requestAnimationFrame(() => document.getElementById('tapButton')?.focus());
  });

  document.querySelectorAll('.start-mantra-btn').forEach((button) => {
    button.addEventListener('click', async () => {
      await startLibraryMantra(button.dataset.mantraId);
    });
  });

  document.querySelectorAll('.learn-mantra-btn').forEach((button) => {
    button.addEventListener('click', async () => {
      let mantra = getMantraById(button.dataset.mantraId);
      if (!mantra) return;
      mantra = await enrichMantraById(mantra.id) || mantra;
      setSelectedMantraId(mantra.id);
      setActiveView('learn');
      recordRecentMantra(mantra.id);
      trackEvent('mantra_detail_opened', { mantra: mantra.title });
      renderUI();
    });
  });

  document.getElementById('mantraSearchInput')?.addEventListener('input', (event) => {
    localStorage.setItem('mantraSearch', event.target.value || '');
    renderUI();
  });

  document.querySelectorAll('.filter-btn').forEach((button) => {
    button.addEventListener('click', () => {
      localStorage.setItem('mantraFilter', button.dataset.filter || 'all');
      renderUI();
    });
  });

  document.querySelectorAll('.favorite-mantra-btn').forEach((button) => {
    button.addEventListener('click', () => {
      toggleFavoriteMantra(button.dataset.mantraId);
      trackEvent('favorite_mantra_toggled');
      markCloudDataDirty('favorite_mantra_toggled');
      renderUI();
    });
  });

  document.querySelectorAll('.share-mantra-btn').forEach((button) => {
    button.addEventListener('click', async () => {
      const mantra = getMantraById(button.dataset.mantraId);
      if (!mantra) return;
      const shareData = {
        title: mantra.title,
        text: `${mantra.title}: ${mantra.meaning}`,
        url: location.href
      };
      if (navigator.share) {
        await navigator.share(shareData).catch(() => {});
      } else {
        await navigator.clipboard?.writeText(`${shareData.text} ${shareData.url}`).catch(() => {});
        announceMessage('Mantra link copied');
      }
      trackEvent('mantra_shared', { mantra: mantra.title });
    });
  });

  document.getElementById('backToLibraryBtn')?.addEventListener('click', () => {
    setSelectedMantraId('');
    trackEvent('mantra_library_back');
    renderUI();
  });

  document.querySelectorAll('.audio-play-btn').forEach((button) => {
    button.addEventListener('click', async () => {
      const mantra = getMantraById(button.dataset.mantraId);
      if (!mantra) return;
      await playMantraAudio(mantra, {
        loop: state.loopAudio,
        speed: state.playbackSpeed
      });
      trackEvent('mantra_audio_played', { mantra: mantra.title });
      renderUI();
    });
  });

  document.querySelectorAll('.audio-pause-btn').forEach((button) => {
    button.addEventListener('click', () => {
      pauseMantraAudio();
      trackEvent('mantra_audio_paused');
      renderUI();
    });
  });

  document.querySelectorAll('.audio-resume-btn').forEach((button) => {
    button.addEventListener('click', async () => {
      const mantra = getMantraById(button.dataset.mantraId);
      if (!mantra) return;
      await resumeMantraAudio(mantra, {
        loop: state.loopAudio,
        speed: state.playbackSpeed
      });
      trackEvent('mantra_audio_resumed', { mantra: mantra.title });
      renderUI();
    });
  });

  document.querySelectorAll('.audio-replay-btn').forEach((button) => {
    button.addEventListener('click', async () => {
      const mantra = getMantraById(button.dataset.mantraId);
      if (!mantra) return;
      await replayMantraAudio(mantra, {
        loop: state.loopAudio,
        speed: state.playbackSpeed
      });
      trackEvent('mantra_audio_replayed', { mantra: mantra.title });
      renderUI();
    });
  });

  document.getElementById('loopAudioBtn')?.addEventListener('click', () => {
    setLoopAudio(!state.loopAudio);
    setMantraAudioLoop(state.loopAudio);
    trackEvent('mantra_audio_loop_changed', { enabled: state.loopAudio });
    markCloudDataDirty('audio_loop_changed');
    renderUI();
  });

  document.getElementById('playbackSpeedSelect')?.addEventListener('change', (event) => {
    setPlaybackSpeed(event.target.value);
    setMantraAudioSpeed(state.playbackSpeed);
    trackEvent('mantra_audio_speed_changed', { speed: state.playbackSpeed });
    markCloudDataDirty('audio_speed_changed');
    renderUI();
  });

  document.getElementById('transcriptLanguageSelect')?.addEventListener('change', (event) => {
    setTranscriptLanguage(event.target.value);
    trackEvent('transcript_language_changed', { language: state.transcriptLanguage });
    markCloudDataDirty('transcript_language_changed');
    renderUI();
  });

  document.getElementById('autoModeBtn')?.addEventListener('click', () => {
    toggleAutoMode();
  });

  document.getElementById('focusModeBtn')?.addEventListener('click', () => {
    focusModeEnabled = !focusModeEnabled;
    trackEvent('focus_mode_changed', { enabled: focusModeEnabled });
    renderUI();
  });

  document.getElementById('sankalpGoalsForm')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const goals = saveSankalpGoals({
      daily: formData.get('daily'),
      weekly: formData.get('weekly'),
      monthly: formData.get('monthly')
    });
    trackEvent('sankalp_goals_saved', goals);
    markCloudDataDirty('sankalp_goals_saved');
    renderUI();
  });

  document.getElementById('dailyReminderForm')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const enabled = formData.get('enabled') === 'on';
    const time = formData.get('time') || '06:00';

    let permission = 'not_requested';
    if (enabled) {
      permission = await requestReminderPermission();
    }

    const reminder = saveDailyReminder({
      enabled: enabled && permission === 'granted',
      time
    });
    scheduleDailyReminder();
    trackEvent('daily_reminder_saved', {
      enabled: reminder.enabled,
      time: reminder.time,
      permission
    });
    markCloudDataDirty('daily_reminder_saved');
    renderUI();
  });

  document.getElementById('exportJsonBtn')?.addEventListener('click', () => {
    exportJSON();
    trackEvent('export_json_clicked');
  });

  document.getElementById('exportCsvBtn')?.addEventListener('click', () => {
    exportCSV();
    trackEvent('export_csv_clicked');
  });

  document.getElementById('backupRestoreInput')?.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    await restoreBackupFile(file);
    markCloudDataDirty('backup_restored');
    trackEvent('backup_restored');
    renderUI();
  });

  document.getElementById('enableCloudSyncBtn')?.addEventListener('click', async () => {
    await enableCloudSync();
    renderUI();
  });

  document.getElementById('syncNowBtn')?.addEventListener('click', async () => {
    await syncNow();
    renderUI();
  });

  document.getElementById('restoreCloudBtn')?.addEventListener('click', async () => {
    const confirmed = confirm('Restore from cloud backup?\n\nLocal valid data will be merged before remote data is applied.');
    if (!confirmed) return;
    await restoreFromCloud();
    renderUI();
  });

  document.getElementById('checkContentUpdatesBtn')?.addEventListener('click', async () => {
    const result = await checkContentUpdates();
    announceMessage(result.updateAvailable
      ? `Content update available: ${result.latestVersion}`
      : `Content is current: ${result.currentVersion}`);
    trackEvent('content_update_checked', result);
  });

  document.getElementById('refreshContentBtn')?.addEventListener('click', async () => {
    await refreshContent().catch(() => null);
    await initializeAndRenderContent();
    trackEvent('content_refreshed');
  });

  document.getElementById('mantraSelect')?.addEventListener('change', e => {
    stopAndRecordSession();

    if (e.target.value === '__custom') {
      const input = prompt('Enter your mantra');
      if (input !== null) {
        const { mantras, added } = addMantra(input);
        if (added) {
          state.mantra = mantras[mantras.length - 1];
          setSelectedMantraId('');
          trackEvent('mantra_added', { mantra: state.mantra });
        }
      }
    } else {
      state.mantra = e.target.value;
      setSelectedMantraId(getMantraByTitle(state.mantra)?.id || '');
    }

    trackEvent('mantra_changed', { mantra: state.mantra });
    markCloudDataDirty('mantra_changed');
    persistState();
    renderUI();
  });

  document.getElementById('malaGoalSelect')?.addEventListener('change', e => {
    stopAndRecordSession();
    state.malaGoal = Number(e.target.value);
    trackEvent('mala_goal_changed', { mala_goal: state.malaGoal });
    markCloudDataDirty('mala_goal_changed');
    persistState();
    renderUI();
  });

  document.getElementById('themeBtn')?.addEventListener('click', () => {
    toggleTheme();
    trackEvent('theme_toggled', {
      theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light'
    });
    markCloudDataDirty('theme_toggled');
    renderUI();
  });

  document.getElementById('largeTextBtn')?.addEventListener('click', () => {
    setLargeText(!state.largeText);
    if (!state.largeText) {
      setFontSizeMode('normal');
    }
    trackEvent('large_text_toggled', { enabled: state.largeText });
    markCloudDataDirty('large_text_toggled');
    renderUI();
  });

  document.getElementById('fontSizeModeSelect')?.addEventListener('change', (event) => {
    setFontSizeMode(event.target.value);
    trackEvent('font_size_changed', { mode: state.fontSizeMode });
    markCloudDataDirty('font_size_changed');
    renderUI();
  });

  document.getElementById('screenReaderModeBtn')?.addEventListener('click', () => {
    setScreenReaderMode(!state.screenReaderMode);
    trackEvent('screen_reader_mode_changed', { enabled: state.screenReaderMode });
    markCloudDataDirty('screen_reader_mode_changed');
    renderUI();
  });

  document.getElementById('voiceAnnouncementsBtn')?.addEventListener('click', () => {
    setVoiceAnnouncements(!state.voiceAnnouncements);
    trackEvent('voice_announcements_changed', { enabled: state.voiceAnnouncements });
    markCloudDataDirty('voice_announcements_changed');
    renderUI();
  });

  document.getElementById('hapticFeedbackBtn')?.addEventListener('click', () => {
    setHapticFeedback(!state.hapticFeedback);
    trackEvent('haptic_feedback_changed', { enabled: state.hapticFeedback });
    markCloudDataDirty('haptic_feedback_changed');
    renderUI();
  });

  document.getElementById('highContrastBtn')?.addEventListener('click', () => {
    setHighContrast(!state.highContrast);
    trackEvent('high_contrast_changed', { enabled: state.highContrast });
    markCloudDataDirty('high_contrast_changed');
    renderUI();
  });

  document.getElementById('reducedMotionBtn')?.addEventListener('click', () => {
    setReducedMotion(!state.reducedMotion);
    trackEvent('reduced_motion_changed', { enabled: state.reducedMotion });
    markCloudDataDirty('reduced_motion_changed');
    renderUI();
  });

  document.getElementById('dyslexiaModeBtn')?.addEventListener('click', () => {
    setDyslexiaMode(!state.dyslexiaMode);
    trackEvent('dyslexia_mode_changed', { enabled: state.dyslexiaMode });
    markCloudDataDirty('dyslexia_mode_changed');
    renderUI();
  });

  document.getElementById('analyticsOptInSetting')?.addEventListener('change', (event) => {
    setAnalyticsEnabled(event.target.checked);
    if (state.analyticsEnabled) {
      initAnalytics();
    }
    trackEvent('analytics_preference_changed', { enabled: state.analyticsEnabled });
  });

  document.querySelectorAll('#guideBtn').forEach((button) => {
    button.addEventListener('click', (event) => {
      lastGuideTrigger = event.currentTarget;
      setGuideDismissed(false);
      state.guideOpen = true;
      trackEvent('guide_opened');
      renderUI();
    });
  });
}

async function startLibraryMantra(id) {
  let mantra = getMantraById(id);
  if (!mantra) return;
  mantra = await enrichMantraById(mantra.id) || mantra;

  const existingMantras = getMantras();
  const alreadyAvailable = existingMantras.some(
    (item) => item.toLowerCase() === mantra.title.toLowerCase()
  );

  if (!alreadyAvailable) {
    addMantra(mantra.title);
  }

  stopAndRecordSession();
  state.mantra = mantra.title;
  recordRecentMantra(mantra.id);
  setSelectedMantraId(mantra.id);
  setActiveView('japa');
  persistState();
  trackEvent('library_mantra_started', { mantra: mantra.title });
  renderUI();
  requestAnimationFrame(() => document.getElementById('tapButton')?.focus());
}

function toggleAutoMode() {
  autoModeEnabled = !autoModeEnabled;
  if (autoModeTimer) {
    window.clearInterval(autoModeTimer);
    autoModeTimer = null;
  }
  if (autoModeEnabled) {
    autoModeTimer = window.setInterval(() => {
      document.dispatchEvent(new CustomEvent('japa:auto-tick'));
    }, 1400);
  }
  trackEvent('japa_auto_mode_changed', { enabled: autoModeEnabled });
  renderUI();
}

function syncTranscriptViewport() {
  const activeLine = document.querySelector('.transcript-line.is-active');
  const transcript = document.getElementById('karaokeTranscript');
  if (!activeLine || !transcript) return;

  if (state.screenReaderMode) {
    const key = `${state.selectedMantraId}:${state.transcriptLanguage}:${activeLine.dataset.transcriptIndex}`;
    if (key !== lastAnnouncedTranscriptKey) {
      lastAnnouncedTranscriptKey = key;
      announceMessage(activeLine.textContent.trim());
    }
  }

  if (state.reducedMotion) return;

  requestAnimationFrame(() => {
    activeLine.scrollIntoView({
      block: 'center',
      inline: 'nearest',
      behavior: state.reducedMotion ? 'auto' : 'smooth'
    });
  });
}

function renderGuideModal() {
  const root = document.getElementById('guideModalRoot');
  if (!root) return;

  if (!state.guideOpen) {
    root.innerHTML = '';
    return;
  }

  root.innerHTML = `
    <div id="guideOverlay" class="guide-overlay" role="dialog" aria-modal="true" aria-labelledby="guideTitle" aria-describedby="guideDesc" tabindex="-1">
      <div class="guide-card">
        <div class="guide-heading">
          <div>
            <p class="section-kicker">Guide</p>
            <h2 id="guideTitle">How to use Digital Mantra Japa</h2>
          </div>
          <button id="closeGuideIconBtn" type="button" class="icon-button" aria-label="Close guide">×</button>
        </div>
        <p id="guideDesc">Quick guide for first use and daily practice.</p>

        <div class="lesson-list compact">
          <article>
            <h3>Main area</h3>
            <p>Tap the center circle to count one bead. You can also focus the circle and press Enter or Space.</p>
          </article>
          <article>
            <h3>Counter and mala</h3>
            <p>Beads increase until your selected mala goal is reached. At completion, bead count resets to 0 and mala count increases by 1.</p>
          </article>
          <article>
            <h3>Data and privacy</h3>
            <p>Your practice data is stored locally in this browser. Analytics remains optional.</p>
          </article>
        </div>

        <label class="guide-checkbox">
          <input id="guideDismissCheckbox" type="checkbox" />
          <span>Do not show this guide on startup</span>
        </label>

        <label class="guide-checkbox">
          <input id="analyticsOptInCheckbox" type="checkbox" ${state.analyticsEnabled ? 'checked' : ''} />
          <span>Allow anonymous usage analytics</span>
        </label>

        <div class="modal-actions">
          <button id="closeGuideBtn" type="button" class="primary-action">Start Chanting</button>
        </div>
      </div>
    </div>
  `;

  wireGuideEvents();
}

function renderJournalModal() {
  const root = document.getElementById('journalModalRoot');
  if (!root) return;

  const sessionId = getPendingJournalSessionId();
  const session = getPracticeSessions().find((item) => item.id === sessionId);
  if (!session || getJournalEntryBySession(sessionId)) {
    root.innerHTML = '';
    return;
  }

  root.innerHTML = `
    <div class="guide-overlay" role="dialog" aria-modal="true" aria-labelledby="journalPromptTitle" tabindex="-1">
      <form id="journalPromptForm" class="guide-card journal-form">
        <div class="guide-heading">
          <div>
            <p class="section-kicker">Journal</p>
            <h2 id="journalPromptTitle">Reflect on this session</h2>
          </div>
          <button id="skipJournalBtn" type="button" class="icon-button" aria-label="Skip journal">×</button>
        </div>
        <p>${escapeHTML(session.mantra)} · ${formatTime(session.durationMs)}</p>
        <div class="field-group">
          <label for="journalMood">Mood</label>
          <select id="journalMood" name="mood">
            ${['peaceful', 'focused', 'grateful', 'restless', 'tired'].map((mood) => `
              <option value="${mood}">${mood}</option>
            `).join('')}
          </select>
        </div>
        <div class="field-group">
          <label for="journalNotes">Notes</label>
          <textarea id="journalNotes" name="notes" rows="3"></textarea>
        </div>
        <div class="field-group">
          <label for="journalReflections">Reflections</label>
          <textarea id="journalReflections" name="reflections" rows="4"></textarea>
        </div>
        <div class="modal-actions">
          <button type="submit" class="primary-action">Save Reflection</button>
        </div>
      </form>
    </div>
  `;

  wireJournalEvents(sessionId);
}

function wireJournalEvents(sessionId) {
  const form = document.getElementById('journalPromptForm');
  const skip = document.getElementById('skipJournalBtn');

  requestAnimationFrame(() => document.getElementById('journalMood')?.focus());

  skip?.addEventListener('click', () => {
    clearPendingJournalSession();
    trackEvent('journal_skipped');
    renderUI();
  });

  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    saveJournalEntry({
      sessionId,
      mood: formData.get('mood'),
      notes: formData.get('notes'),
      reflections: formData.get('reflections')
    });
    clearPendingJournalSession();
    markCloudDataDirty('journal_saved');
    trackEvent('journal_saved');
    renderUI();
  });
}

function closeGuide() {
  const shouldDismiss = document.getElementById('guideDismissCheckbox')?.checked;
  const analyticsOptIn = document.getElementById('analyticsOptInCheckbox')?.checked;

  setGuideDismissed(Boolean(shouldDismiss));
  setAnalyticsEnabled(Boolean(analyticsOptIn));

  if (analyticsOptIn) {
    initAnalytics();
  }

  state.guideOpen = false;
  trackEvent('guide_closed', {
    dismissed_on_startup: Boolean(shouldDismiss),
    analytics_enabled: Boolean(analyticsOptIn)
  });
  renderUI();

  if (lastGuideTrigger?.focus) {
    lastGuideTrigger.focus();
  }
}

function wireGuideEvents() {
  const overlay = document.getElementById('guideOverlay');
  const closeBtn = document.getElementById('closeGuideBtn');
  const closeIconBtn = document.getElementById('closeGuideIconBtn');

  if (!overlay || !closeBtn) return;

  const focusableSelector = [
    'button',
    'a[href]',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(',');

  const focusables = Array.from(overlay.querySelectorAll(focusableSelector));
  const firstFocusable = focusables[0] || closeBtn;
  const lastFocusable = focusables[focusables.length - 1] || closeBtn;

  requestAnimationFrame(() => {
    firstFocusable.focus({ preventScroll: true });
  });

  closeBtn.addEventListener('click', closeGuide);
  closeIconBtn?.addEventListener('click', closeGuide);

  overlay.addEventListener('click', (event) => {
    if (event.target.id !== 'guideOverlay') return;
    closeGuide();
  });

  overlay.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeGuide();
      return;
    }

    if (event.key !== 'Tab') return;

    if (event.shiftKey && document.activeElement === firstFocusable) {
      event.preventDefault();
      lastFocusable.focus();
      return;
    }

    if (!event.shiftKey && document.activeElement === lastFocusable) {
      event.preventDefault();
      firstFocusable.focus();
    }
  });
}

function renderStats(stats) {
  if (!Object.keys(stats).length) {
    return `<p class="empty-state">No stats yet. Complete a mala to begin your progress history.</p>`;
  }

  return Object.entries(stats).map(([mantra, data]) => `
    <article class="stat-row">
      <div>
        <h3 lang="sa">${escapeHTML(mantra)}</h3>
        <p>Time: ${formatTime(data.timeMs)}</p>
      </div>
      <strong>${data.malas} malas</strong>
    </article>
  `).join('');
}

function formatTime(ms) {
  const totalSeconds = Math.floor(ms / 1000);

  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return '0 sec';
  }

  if (totalSeconds < 60) {
    return `${totalSeconds} sec`;
  }

  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return seconds ? `${minutes} min ${seconds} sec` : `${minutes} min`;
}

function formatHours(ms) {
  const hours = Number(ms || 0) / 3600000;
  if (hours < 0.1) return '0h';
  if (hours < 10) return `${hours.toFixed(1)}h`;
  return `${Math.round(hours)}h`;
}
