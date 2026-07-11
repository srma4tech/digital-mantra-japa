import {
  getAllMantraContent,
  getContentIndexEntries,
  loadContent,
  loadMantraContent
} from './content-service.js';

export const MANTRA_LIBRARY = [
  {
    id: 'om-namah-shivaya',
    title: 'Om Namah Shivaya',
    deity: 'Shiva',
    image: './assets/deities/shiva.svg',
    audio: './assets/audio/om-namah-shivaya.wav',
    shortDescription: 'A Shiva mantra for inner steadiness, surrender, and focused repetition.',
    benefits: [
      'Supports calm attention',
      'Encourages devotion and surrender',
      'Works well for daily mala practice'
    ],
    transcript: {
      sanskrit: 'ॐ नमः शिवाय',
      hindi: 'Om Namah Shivaya',
      english: 'Om Namah Shivaya'
    },
    timedTranscript: [
      {
        start: 0,
        end: 0.45,
        text: {
          sanskrit: 'ॐ',
          hindi: 'Om',
          english: 'Om'
        }
      },
      {
        start: 0.45,
        end: 0.95,
        text: {
          sanskrit: 'नमः',
          hindi: 'Namah',
          english: 'Namah'
        }
      },
      {
        start: 0.95,
        end: 1.6,
        text: {
          sanskrit: 'शिवाय',
          hindi: 'Shivaya',
          english: 'Shivaya'
        }
      }
    ],
    meaning: 'I bow to Shiva, the auspicious consciousness within all beings.',
    variants: {
      sanskrit: 'ॐ नमः शिवाय',
      hindiTransliteration: 'Om Namah Shivaya',
      englishTransliteration: 'Om Namah Shivaya'
    }
  },
  {
    id: 'waheguru',
    title: 'Waheguru',
    deity: 'Waheguru',
    image: './assets/deities/waheguru.svg',
    audio: './assets/audio/waheguru.wav',
    shortDescription: 'A naam simran mantra centered on wonder, remembrance, and divine wisdom.',
    benefits: [
      'Encourages mindful remembrance',
      'Simple for breath-led repetition',
      'Supports a steady meditative rhythm'
    ],
    transcript: {
      sanskrit: 'ਵਾਹਿਗੁਰੂ',
      hindi: 'Vaheguru',
      english: 'Waheguru'
    },
    timedTranscript: [
      {
        start: 0,
        end: 0.8,
        text: {
          sanskrit: 'ਵਾਹਿ',
          hindi: 'Vahe',
          english: 'Wahe'
        }
      },
      {
        start: 0.8,
        end: 1.6,
        text: {
          sanskrit: 'ਗੁਰੂ',
          hindi: 'Guru',
          english: 'Guru'
        }
      }
    ],
    meaning: 'Wonderful teacher; an expression of awe toward the divine source of wisdom.',
    variants: {
      sanskrit: 'ਵਾਹਿਗੁਰੂ',
      hindiTransliteration: 'Vaheguru',
      englishTransliteration: 'Waheguru'
    }
  },
  {
    id: 'hare-krishna',
    title: 'Hare Krishna',
    deity: 'Krishna',
    image: './assets/deities/krishna.svg',
    audio: './assets/audio/hare-krishna.wav',
    shortDescription: 'A Krishna mantra for devotion, joy, and attentive chanting.',
    benefits: [
      'Supports devotional focus',
      'Encourages rhythmic chanting',
      'Helpful for call-and-response practice'
    ],
    transcript: {
      sanskrit: 'हरे कृष्ण हरे कृष्ण',
      hindi: 'Hare Krishna Hare Krishna',
      english: 'Hare Krishna Hare Krishna'
    },
    timedTranscript: [
      {
        start: 0,
        end: 0.4,
        text: {
          sanskrit: 'हरे',
          hindi: 'Hare',
          english: 'Hare'
        }
      },
      {
        start: 0.4,
        end: 0.8,
        text: {
          sanskrit: 'कृष्ण',
          hindi: 'Krishna',
          english: 'Krishna'
        }
      },
      {
        start: 0.8,
        end: 1.2,
        text: {
          sanskrit: 'हरे',
          hindi: 'Hare',
          english: 'Hare'
        }
      },
      {
        start: 1.2,
        end: 1.6,
        text: {
          sanskrit: 'कृष्ण',
          hindi: 'Krishna',
          english: 'Krishna'
        }
      }
    ],
    meaning: 'A devotional call to Krishna and the divine energy of devotion.',
    variants: {
      sanskrit: 'हरे कृष्ण हरे कृष्ण',
      hindiTransliteration: 'Hare Krishna Hare Krishna',
      englishTransliteration: 'Hare Krishna Hare Krishna'
    }
  }
];

const DEFAULT_IMAGE = './assets/icons/icon-512.png';
const IMAGE_BASE_URL = './assets/images/deities/';
const AUDIO_BASE_URL = './assets/audio/mantras/';
const LEGACY_IMAGE_BASE_URL = './assets/deities/';
const LEGACY_AUDIO_BASE_URL = './assets/audio/';

let activeLibrary = [...MANTRA_LIBRARY];
let libraryLoadPromise = null;

function normalizeTranscript(transcript = []) {
  return transcript.map((segment, index) => ({
    start: Number(segment.start) || 0,
    end: Number(segment.end) || Number(segment.start) || index + 1,
    text: {
      sanskrit: segment.sanskrit || segment.hindi || segment.english || '',
      hindi: segment.hindi || segment.sanskrit || segment.english || '',
      english: segment.english || segment.hindi || segment.sanskrit || ''
    }
  }));
}

function mediaUrl(base, file) {
  if (!file) return '';
  if (/^(https?:|\.\/|\/)/.test(file)) return file;
  return `${base}${file}`;
}

function slugFrom(value = '') {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function resolveImage(mantra, fallback = {}) {
  const file = mantra.image?.file || mantra.image || '';
  if (file) return mediaUrl(IMAGE_BASE_URL, file);
  if (fallback.image) return fallback.image;
  const deitySlug = slugFrom(mantra.deity?.id || mantra.category || fallback.deity);
  return deitySlug ? `${IMAGE_BASE_URL}${deitySlug}.png` : DEFAULT_IMAGE;
}

function resolveAudio(mantra, fallback = {}) {
  const file = mantra.audio?.file || mantra.audio || '';
  if (file) return mediaUrl(AUDIO_BASE_URL, file);
  if (fallback.audio) return fallback.audio;
  return '';
}

function normalizeContentMantra(mantra, fallback = {}) {
  const deityId = mantra.deity?.id || mantra.category || '';
  const deityName = mantra.deity?.name || fallback.deity || mantra.category || 'Divine';
  const transcript = {
    sanskrit: mantra.sanskrit || fallback.transcript?.sanskrit || mantra.hindiTransliteration || mantra.englishTransliteration || mantra.title,
    hindi: mantra.hindiTransliteration || fallback.transcript?.hindi || mantra.sanskrit || mantra.englishTransliteration || mantra.title,
    english: mantra.englishTransliteration || fallback.transcript?.english || mantra.title
  };

  return {
    ...fallback,
    id: fallback.id || mantra.id,
    title: fallback.title || mantra.title,
    deity: deityName,
    image: resolveImage(mantra, fallback),
    fallbackImage: fallback.image || (deityId ? `${IMAGE_BASE_URL}${deityId}.png` : DEFAULT_IMAGE),
    audio: resolveAudio(mantra, fallback),
    fallbackAudio: fallback.audio || '',
    shortDescription: mantra.learn?.overview || mantra.shortMeaning || mantra.detailedMeaning || '',
    benefits: Array.isArray(mantra.benefits) ? mantra.benefits.slice(0, 5) : (fallback.benefits || []),
    transcript,
    timedTranscript: normalizeTranscript(mantra.transcript?.length ? mantra.transcript : fallback.timedTranscript),
    meaning: mantra.detailedMeaning || mantra.shortMeaning || mantra.accessibility?.simpleMeaning || '',
    variants: {
      sanskrit: transcript.sanskrit,
      hindiTransliteration: transcript.hindi,
      englishTransliteration: transcript.english
    },
    contentMeta: {
      category: mantra.category,
      tags: mantra.tags || [],
      difficulty: mantra.difficulty,
      recommendedCounts: mantra.recommendedCounts || [],
      bestTime: mantra.bestTime || [],
      whenToChant: mantra.whenToChant || [],
      learn: mantra.learn || {},
      accessibility: mantra.accessibility || {},
      seo: mantra.seo || {},
      contentVersion: mantra.contentVersion || '',
      raw: mantra
    }
  };
}

function normalizeIndexEntry(entry, fallback = {}) {
  return {
    ...fallback,
    id: fallback.id || entry.id,
    title: fallback.title || entry.title,
    deity: entry.deity?.name || fallback.deity || entry.category || 'Divine',
    image: fallback.image || DEFAULT_IMAGE,
    fallbackImage: fallback.image || DEFAULT_IMAGE,
    audio: fallback.audio || '',
    fallbackAudio: fallback.audio || '',
    shortDescription: fallback.shortDescription || `${entry.deity?.name || entry.category || 'Mantra'} practice guide`,
    benefits: fallback.benefits || [],
    transcript: fallback.transcript || {
      sanskrit: entry.title,
      hindi: entry.title,
      english: entry.title
    },
    timedTranscript: fallback.timedTranscript || [],
    meaning: fallback.meaning || '',
    variants: fallback.variants || {
      sanskrit: entry.title,
      hindiTransliteration: entry.title,
      englishTransliteration: entry.title
    },
    contentMeta: {
      category: entry.category,
      tags: entry.tags || [],
      difficulty: entry.difficulty,
      durationSeconds: entry.durationSeconds,
      indexEntry: entry
    }
  };
}

export function initializeMantraLibrary() {
  if (libraryLoadPromise) return libraryLoadPromise;

  libraryLoadPromise = loadContent()
    .then(() => {
      const contentById = getAllMantraContent();
      const indexEntries = getContentIndexEntries();
      const fallbackById = new Map(MANTRA_LIBRARY.map((mantra) => [mantra.id, mantra]));
      const indexById = new Map(indexEntries.map((entry) => [entry.id, entry]));
      const enriched = MANTRA_LIBRARY.map((mantra) => {
        const content = contentById[mantra.id];
        const indexEntry = indexById.get(mantra.id);
        return content ? normalizeContentMantra(content, mantra) : mantra;
      });
      indexEntries.forEach((entry) => {
        if (!fallbackById.has(entry.id) && !contentById[entry.id]) {
          enriched.push(normalizeIndexEntry(entry));
        }
      });
      Object.values(contentById).forEach((content) => {
        if (!fallbackById.has(content.id)) {
          enriched.push(normalizeContentMantra(content));
        }
      });
      activeLibrary = enriched.filter((mantra) => mantra.id && mantra.title);
      return activeLibrary;
    })
    .catch(() => activeLibrary);

  return libraryLoadPromise;
}

export function reloadMantraLibrary() {
  libraryLoadPromise = null;
  activeLibrary = [...MANTRA_LIBRARY];
  return initializeMantraLibrary();
}

export async function enrichMantraById(id) {
  const existing = getMantraById(id);
  const content = await loadMantraContent(id);
  if (!content) return existing;
  const enriched = normalizeContentMantra(content, existing || {});
  activeLibrary = activeLibrary.map((mantra) => mantra.id === id ? enriched : mantra);
  if (!activeLibrary.some((mantra) => mantra.id === id)) {
    activeLibrary.push(enriched);
  }
  return enriched;
}

export function getMediaFallbackImage() {
  return DEFAULT_IMAGE;
}

export function getMantraLibrary() {
  return activeLibrary;
}

export function getMantraById(id) {
  return activeLibrary.find((mantra) => mantra.id === id) || null;
}

export function getMantraByTitle(title) {
  return activeLibrary.find(
    (mantra) => mantra.title.toLowerCase() === String(title).toLowerCase()
  ) || null;
}
