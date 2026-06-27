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

const CONTENT_INDEX_URL = './content/index.json';
const CONTENT_MANTRA_BASE_URL = './content/';
const DEFAULT_IMAGE = './assets/icons/icon-512.png';
const DEITY_IMAGES = {
  shiva: './assets/deities/shiva.svg',
  krishna: './assets/deities/krishna.svg',
  vishnu: './assets/deities/krishna.svg',
  waheguru: './assets/deities/waheguru.svg'
};
const EXISTING_AUDIO = {
  'om-namah-shivaya': './assets/audio/om-namah-shivaya.wav',
  'hare-krishna': './assets/audio/hare-krishna.wav',
  'hare-krishna-mahamantra': './assets/audio/hare-krishna.wav',
  waheguru: './assets/audio/waheguru.wav'
};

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

function normalizeContentMantra(mantra) {
  const deityId = mantra.deity?.id || mantra.category || '';
  const deityName = mantra.deity?.name || mantra.category || 'Divine';
  const transcript = {
    sanskrit: mantra.sanskrit || mantra.hindiTransliteration || mantra.englishTransliteration || mantra.title,
    hindi: mantra.hindiTransliteration || mantra.sanskrit || mantra.englishTransliteration || mantra.title,
    english: mantra.englishTransliteration || mantra.title
  };

  return {
    id: mantra.id,
    title: mantra.title,
    deity: deityName,
    image: DEITY_IMAGES[deityId] || DEFAULT_IMAGE,
    audio: EXISTING_AUDIO[mantra.id] || '',
    shortDescription: mantra.learn?.overview || mantra.shortMeaning || mantra.detailedMeaning || '',
    benefits: Array.isArray(mantra.benefits) ? mantra.benefits.slice(0, 4) : [],
    transcript,
    timedTranscript: normalizeTranscript(mantra.transcript),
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
      accessibility: mantra.accessibility || {}
    }
  };
}

async function fetchJSON(url) {
  const response = await fetch(url, { cache: 'force-cache' });
  if (!response.ok) {
    throw new Error(`Unable to load ${url}`);
  }
  return response.json();
}

export function initializeMantraLibrary() {
  if (libraryLoadPromise) return libraryLoadPromise;

  libraryLoadPromise = fetchJSON(CONTENT_INDEX_URL)
    .then((index) => Promise.all(
      (index.mantras || []).map((entry) =>
        fetchJSON(`${CONTENT_MANTRA_BASE_URL}${entry.file}`)
      )
    ))
    .then((mantras) => {
      const normalized = mantras
        .map(normalizeContentMantra)
        .filter((mantra) => mantra.id && mantra.title);

      if (normalized.length) {
        activeLibrary = normalized;
      }

      return activeLibrary;
    })
    .catch(() => activeLibrary);

  return libraryLoadPromise;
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
