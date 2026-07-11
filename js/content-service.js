const CONTENT_BASE_URL = './content/';
const CONTENT_INDEX_URL = `${CONTENT_BASE_URL}index.json`;
const FESTIVAL_URL = `${CONTENT_BASE_URL}festival.json`;
const FESTIVAL_IMAGE_BASE_URL = './assets/images/festivals/';
const CACHE_KEY = 'contentCache';
const FAVORITES_KEY = 'favoriteMantras';
const RECENT_KEY = 'recentMantras';
const BROKEN_ASSETS_KEY = 'brokenContentAssets';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

let contentState = {
  version: 'fallback',
  updatedAt: '',
  status: 'fallback',
  index: null,
  indexEntries: [],
  mantras: {},
  quotes: [],
  reflections: [],
  festivals: []
};
let loadPromise = null;
let lastValidation = {
  errors: [],
  warnings: []
};

function readJSON(key, fallback) {
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // LocalStorage may be unavailable or full; runtime state still remains usable.
  }
}

function todayIndex(total) {
  if (!total) return 0;
  const start = new Date(new Date().getFullYear(), 0, 0);
  const diff = Date.now() - start.getTime();
  const day = Math.floor(diff / 86400000);
  return Math.max(0, (day - 1) % total);
}

function slugFrom(value = '') {
  const slug = String(value)
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return {
    'maha-shivaratri': 'mahashivratri',
    'ganesh-chaturthi': 'ganesh-chaturthi',
    'makar-sankranti': 'makar-sankranti'
  }[slug] || slug;
}

async function fetchJSON(url, options = {}) {
  const response = await fetch(url, { cache: options.cache || 'force-cache' });
  if (!response.ok) throw new Error(`Unable to load ${url}`);
  return response.json();
}

function mediaUrl(base, file) {
  if (!file) return '';
  if (/^(https?:|\.\/|\/)/.test(file)) return file;
  return `${base}${file}`;
}

function validationResult(errors = [], warnings = []) {
  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

function isObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

function isValidId(value) {
  return /^[a-z0-9][a-z0-9-]*$/.test(String(value || ''));
}

export function validateContentIndex(index) {
  const errors = [];
  const warnings = [];
  if (!isObject(index)) errors.push('index.json must be an object.');
  if (!Array.isArray(index?.mantras)) errors.push('index.json requires a mantras array.');
  if (!index?.contentVersion) warnings.push('index.json is missing contentVersion.');

  const ids = new Set();
  (index?.mantras || []).forEach((entry, indexNumber) => {
    if (!isValidId(entry?.id)) errors.push(`mantras[${indexNumber}] has an invalid id.`);
    if (!entry?.file) errors.push(`mantras[${indexNumber}] is missing file.`);
    if (entry?.id && ids.has(entry.id)) errors.push(`Duplicate mantra id: ${entry.id}.`);
    if (entry?.id) ids.add(entry.id);
    if (!entry?.title) warnings.push(`mantras[${indexNumber}] is missing title.`);
  });

  return validationResult(errors, warnings);
}

export function validateMantraContent(mantra) {
  const errors = [];
  const warnings = [];
  if (!isObject(mantra)) errors.push('Mantra content must be an object.');
  if (!isValidId(mantra?.id)) errors.push('Mantra content has an invalid id.');
  if (!mantra?.title) warnings.push(`${mantra?.id || 'unknown'} is missing title.`);
  if (!mantra?.deity?.name && !mantra?.category) warnings.push(`${mantra?.id || 'unknown'} is missing deity/category.`);
  if (!mantra?.sanskrit && !mantra?.hindiTransliteration && !mantra?.englishTransliteration) {
    warnings.push(`${mantra?.id || 'unknown'} is missing language variants.`);
  }
  if (!Array.isArray(mantra?.benefits)) warnings.push(`${mantra?.id || 'unknown'} benefits should be an array.`);
  if (!Array.isArray(mantra?.transcript)) warnings.push(`${mantra?.id || 'unknown'} transcript should be an array.`);
  return validationResult(errors, warnings);
}

export function validateDailyContent(payload, collectionName, itemTextField) {
  const errors = [];
  const warnings = [];
  const collection = payload?.[collectionName];
  if (!isObject(payload)) errors.push(`${collectionName} payload must be an object.`);
  if (!Array.isArray(collection)) errors.push(`${collectionName} must be an array.`);
  (collection || []).forEach((item, indexNumber) => {
    if (!Number.isFinite(Number(item?.day))) warnings.push(`${collectionName}[${indexNumber}] is missing numeric day.`);
    if (!item?.[itemTextField]) warnings.push(`${collectionName}[${indexNumber}] is missing ${itemTextField}.`);
  });
  return validationResult(errors, warnings);
}

export function validateFestivalCalendar(payload) {
  const errors = [];
  const warnings = [];
  const festivals = payload?.festivals;
  if (!isObject(payload)) errors.push('festival.json payload must be an object.');
  if (!Array.isArray(festivals)) errors.push('festival.json requires a festivals array.');

  const ids = new Set();
  (festivals || []).forEach((festival, indexNumber) => {
    const label = festival?.id || `festivals[${indexNumber}]`;
    if (!isValidId(festival?.id)) errors.push(`festivals[${indexNumber}] has an invalid id.`);
    if (festival?.id && ids.has(festival.id)) errors.push(`Duplicate festival id: ${festival.id}.`);
    if (festival?.id) ids.add(festival.id);
    if (!festival?.title) warnings.push(`${label} is missing title.`);
    if (!festival?.date && !festival?.monthDay) warnings.push(`${label} is missing date/monthDay.`);
    if (festival?.date && Number.isNaN(Date.parse(`${festival.date}T00:00:00`))) warnings.push(`${label} has an invalid date.`);
    if (festival?.monthDay && !/^\d{2}-\d{2}$/.test(String(festival.monthDay))) warnings.push(`${label} has an invalid monthDay.`);
    if (!festival?.image?.file) warnings.push(`${label} is missing image.file.`);
  });

  return validationResult(errors, warnings);
}

function startOfLocalDay(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function normalizeFestivalDate(festival, referenceDate = new Date()) {
  if (festival.date) {
    const parsed = new Date(`${festival.date}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  if (festival.monthDay) {
    const [month, day] = String(festival.monthDay).split('-').map(Number);
    const date = new Date(referenceDate.getFullYear(), month - 1, day);
    if (date < startOfLocalDay(referenceDate)) date.setFullYear(date.getFullYear() + 1);
    return date;
  }

  return null;
}

function rememberValidation(...results) {
  lastValidation = results.reduce((summary, result) => ({
    errors: [...summary.errors, ...(result?.errors || [])],
    warnings: [...summary.warnings, ...(result?.warnings || [])]
  }), { errors: [], warnings: [] });
}

function loadCachedContent() {
  const cached = readJSON(CACHE_KEY, null);
  if (!cached?.version || !cached?.cachedAt) return false;
  const freshEnough = Date.now() - Date.parse(cached.cachedAt) < CACHE_TTL_MS;
  if (!freshEnough && navigator.onLine) return false;
  contentState = {
    ...contentState,
    ...cached,
    status: navigator.onLine ? 'cached' : 'offline'
  };
  return true;
}

function saveCachedContent() {
  writeJSON(CACHE_KEY, {
    version: contentState.version,
    updatedAt: contentState.updatedAt,
    cachedAt: new Date().toISOString(),
    index: contentState.index,
    indexEntries: contentState.indexEntries,
    mantras: contentState.mantras,
    quotes: contentState.quotes,
    reflections: contentState.reflections,
    festivals: contentState.festivals
  });
}

export async function loadContent() {
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const hasUsableCache = loadCachedContent();

    try {
      const index = await fetchJSON(CONTENT_INDEX_URL);
      const indexValidation = validateContentIndex(index);
      if (!indexValidation.valid) {
        throw new Error(indexValidation.errors.join(' '));
      }
      const mantraEntries = Array.isArray(index.mantras) ? index.mantras : [];
      const quotes = await fetchJSON(`${CONTENT_BASE_URL}quotes/daily-quotes.json`).catch(() => ({ quotes: [] }));
      const reflections = await fetchJSON(`${CONTENT_BASE_URL}reflections/daily-reflections.json`).catch(() => ({ reflections: [] }));
      const festivalCalendar = await fetchJSON(FESTIVAL_URL).catch(() => ({ festivals: [] }));
      const quotesValidation = validateDailyContent(quotes, 'quotes', 'quote');
      const reflectionsValidation = validateDailyContent(reflections, 'reflections', 'prompt');
      const festivalValidation = validateFestivalCalendar(festivalCalendar);
      rememberValidation(indexValidation, quotesValidation, reflectionsValidation, festivalValidation);

      contentState = {
        ...contentState,
        version: index.contentVersion || '1',
        updatedAt: new Date().toISOString(),
        status: 'ready',
        index,
        indexEntries: mantraEntries,
        mantras: contentState.mantras || {},
        quotes: Array.isArray(quotes.quotes) ? quotes.quotes : [],
        reflections: Array.isArray(reflections.reflections) ? reflections.reflections : [],
        festivals: normalizeFestivals(festivalCalendar.festivals || [])
      };
      saveCachedContent();
    } catch {
      if (!hasUsableCache) {
        contentState = { ...contentState, status: 'fallback' };
      }
    }

    return contentState;
  })();

  return loadPromise;
}

export async function loadMantraContent(id) {
  await loadContent();
  if (contentState.mantras?.[id]) return contentState.mantras[id];

  const entry = contentState.indexEntries.find((item) => item.id === id);
  if (!entry?.file) return null;

  try {
    const mantra = await fetchJSON(`${CONTENT_BASE_URL}${entry.file}`);
    const validation = validateMantraContent(mantra);
    rememberValidation(validation);
    if (!validation.valid) {
      throw new Error(validation.errors.join(' '));
    }
    contentState.mantras = {
      ...contentState.mantras,
      [id]: mantra
    };
    saveCachedContent();
    return mantra;
  } catch {
    return contentState.mantras?.[id] || null;
  }
}

export async function refreshContent() {
  loadPromise = null;
  const index = await fetchJSON(CONTENT_INDEX_URL, { cache: 'reload' });
  const validation = validateContentIndex(index);
  rememberValidation(validation);
  if (!validation.valid) {
    throw new Error(validation.errors.join(' '));
  }
  localStorage.removeItem(CACHE_KEY);
  contentState = {
    version: index.contentVersion || '1',
    updatedAt: new Date().toISOString(),
    status: 'refreshing',
    index,
    indexEntries: Array.isArray(index.mantras) ? index.mantras : [],
    mantras: {},
    quotes: [],
    reflections: [],
    festivals: []
  };
  return loadContent();
}

export async function checkContentUpdates() {
  try {
    const index = await fetchJSON(CONTENT_INDEX_URL, { cache: 'reload' });
    return {
      currentVersion: contentState.version,
      latestVersion: index.contentVersion || '1',
      updateAvailable: Boolean(index.contentVersion && index.contentVersion !== contentState.version)
    };
  } catch {
    return {
      currentVersion: contentState.version,
      latestVersion: contentState.version,
      updateAvailable: false
    };
  }
}

export function getContentStatus() {
  const cache = readJSON(CACHE_KEY, {});
  return {
    version: contentState.version,
    status: contentState.status,
    lastUpdated: contentState.updatedAt || cache.updatedAt || '',
    cachedAt: cache.cachedAt || '',
    mantraCount: contentState.indexEntries.length || Object.keys(contentState.mantras || {}).length,
    loadedMantraCount: Object.keys(contentState.mantras || {}).length,
    quoteCount: contentState.quotes.length,
    reflectionCount: contentState.reflections.length,
    festivalCount: contentState.festivals.length,
    brokenAssetCount: getBrokenContentAssets().length
  };
}

export function getContentValidationStatus() {
  return {
    errors: [...lastValidation.errors],
    warnings: [...lastValidation.warnings]
  };
}

export function getContentIndexEntries() {
  return contentState.indexEntries || [];
}

export function getMantraContent(id) {
  return contentState.mantras?.[id] || null;
}

export function getAllMantraContent() {
  return contentState.mantras || {};
}

export function getTodaysQuote() {
  return contentState.quotes[todayIndex(contentState.quotes.length)] || null;
}

export function getTodaysReflection() {
  return contentState.reflections[todayIndex(contentState.reflections.length)] || null;
}

function normalizeFestivals(festivals = []) {
  return festivals
    .filter((festival) => isObject(festival) && festival.id)
    .map((festival) => ({
      ...festival,
      imageUrl: getFestivalImage(festival)
    }));
}

function summarizeFestival(festival, referenceDate = new Date()) {
  if (!festival) return null;
  const date = normalizeFestivalDate(festival, referenceDate);
  if (!date) return null;
  const today = startOfLocalDay(referenceDate);
  if (date < today) return null;
  const daysRemaining = Math.max(0, Math.round((date.getTime() - today.getTime()) / 86400000));
  return {
    ...festival,
    date: date.toISOString().slice(0, 10),
    daysRemaining,
    isToday: daysRemaining === 0,
    imageUrl: festival.imageUrl || getFestivalImage(festival)
  };
}

export function getFestivalImage(festivalNameOrFestival) {
  const file = festivalNameOrFestival?.image?.file || '';
  if (file) return mediaUrl(FESTIVAL_IMAGE_BASE_URL, file);
  const slug = slugFrom(festivalNameOrFestival?.title || festivalNameOrFestival);
  if (!slug) return '';
  const extension = slug === 'ram-navami' ? 'jfif' : 'png';
  return `${FESTIVAL_IMAGE_BASE_URL}${slug}.${extension}`;
}

export function getFestivalStatus(referenceDate = new Date()) {
  const festivals = contentState.festivals
    .map((festival) => summarizeFestival(festival, referenceDate))
    .filter(Boolean)
    .sort((a, b) => a.daysRemaining - b.daysRemaining);
  const today = festivals.find((festival) => festival.isToday) || null;
  const upcoming = festivals.find((festival) => !festival.isToday) || today || null;
  return {
    today,
    upcoming,
    count: contentState.festivals.length
  };
}

export function getBrokenContentAssets() {
  const assets = readJSON(BROKEN_ASSETS_KEY, []);
  return Array.isArray(assets) ? assets : [];
}

export function recordBrokenContentAsset(src, context = '') {
  if (!src) return;
  const assets = getBrokenContentAssets();
  writeJSON(BROKEN_ASSETS_KEY, [
    {
      src,
      context,
      detectedAt: new Date().toISOString()
    },
    ...assets.filter((asset) => asset.src !== src)
  ].slice(0, 50));
}

export function getFavoriteMantraIds() {
  const ids = readJSON(FAVORITES_KEY, []);
  return Array.isArray(ids) ? ids : [];
}

export function isFavoriteMantra(id) {
  return getFavoriteMantraIds().includes(id);
}

export function toggleFavoriteMantra(id) {
  const favorites = getFavoriteMantraIds();
  const next = favorites.includes(id)
    ? favorites.filter((item) => item !== id)
    : [id, ...favorites];
  writeJSON(FAVORITES_KEY, next.slice(0, 24));
  return next;
}

export function recordRecentMantra(id) {
  if (!id) return;
  const recent = readJSON(RECENT_KEY, []);
  writeJSON(RECENT_KEY, [id, ...recent.filter((item) => item !== id)].slice(0, 8));
}

export function getRecentMantraIds() {
  const ids = readJSON(RECENT_KEY, []);
  return Array.isArray(ids) ? ids : [];
}

export async function getStorageEstimate() {
  if (!navigator.storage?.estimate) return null;
  return navigator.storage.estimate();
}
