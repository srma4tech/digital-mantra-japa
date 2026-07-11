import assert from 'node:assert/strict';

function createLocalStorage() {
  const store = new Map();
  return {
    get length() {
      return store.size;
    },
    key(index) {
      return [...store.keys()][index] || null;
    },
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    }
  };
}

globalThis.localStorage = createLocalStorage();
globalThis.navigator = {
  onLine: true,
  vibrate() {},
  serviceWorker: null,
  doNotTrack: '1'
};
globalThis.window = {
  setTimeout,
  clearTimeout,
  addEventListener() {},
  removeEventListener() {},
  AudioContext: null,
  webkitAudioContext: null
};
globalThis.document = {
  body: {
    classList: { toggle() {}, add() {}, remove() {} },
    appendChild() {}
  },
  documentElement: {
    classList: { contains() { return false; }, toggle() {} },
    dataset: {}
  },
  head: { appendChild() {} },
  createElement() {
    return {
      style: {},
      classList: { add() {}, remove() {} },
      setAttribute() {},
      addEventListener() {},
      removeEventListener() {},
      appendChild() {},
      click() {},
      remove() {}
    };
  },
  getElementById() {
    return null;
  },
  querySelectorAll() {
    return [];
  },
  querySelector() {
    return null;
  },
  addEventListener() {}
};
globalThis.CustomEvent = class CustomEvent extends Event {
  constructor(type, init = {}) {
    super(type);
    this.detail = init.detail;
  }
};
globalThis.Audio = class {
  constructor() {
    this.src = '';
    this.currentTime = 0;
    this.duration = 0;
    this.loop = false;
    this.playbackRate = 1;
    this.ended = false;
  }
  addEventListener() {}
  removeEventListener() {}
  dispatchEvent() {}
  pause() {}
  async play() {}
};
globalThis.Blob = class {
  constructor(parts, options) {
    this.parts = parts;
    this.type = options?.type;
  }
};
globalThis.URL = {
  createObjectURL() { return 'blob:test'; },
  revokeObjectURL() {}
};

async function testContentValidation() {
  const {
    validateContentIndex,
    validateDailyContent,
    validateFestivalCalendar,
    validateMantraContent
  } = await import('../js/content-service.js');

  assert.equal(validateContentIndex({ contentVersion: '1', mantras: [{ id: 'om-test', file: 'mantras/om-test.json' }] }).valid, true);
  assert.equal(validateContentIndex({ mantras: [{ id: 'Bad Id' }] }).valid, false);
  assert.equal(validateMantraContent({ id: 'om-test', title: 'Om Test', transcript: [] }).valid, true);
  assert.equal(validateMantraContent({ id: 'Bad Id' }).valid, false);
  assert.equal(validateDailyContent({ quotes: [{ day: 1, quote: 'Practice.' }] }, 'quotes', 'quote').valid, true);
  assert.equal(validateFestivalCalendar({ festivals: [{ id: 'guru-purnima', title: 'Guru Purnima', monthDay: '07-29' }] }).valid, true);
  assert.equal(validateFestivalCalendar({ festivals: [{ id: 'Bad Id' }] }).valid, false);
}

async function testExportRestore() {
  const { restoreBackupFile, getExportKeys } = await import('../js/export-service.js');
  localStorage.clear();
  const file = {
    text: () => Promise.resolve(JSON.stringify({
      data: {
        beads: 5,
        lifetime: 108,
        favoriteMantras: ['om-namah-shivaya'],
        practiceLog: { '2026-07-05': 1 },
        unexpected: 'ignored'
      }
    }))
  };
  await restoreBackupFile(file);
  assert.equal(localStorage.getItem('beads'), '5');
  assert.equal(localStorage.getItem('lifetime'), '108');
  assert.deepEqual(JSON.parse(localStorage.getItem('favoriteMantras')), ['om-namah-shivaya']);
  assert.equal(localStorage.getItem('unexpected'), null);
  assert.ok(getExportKeys().includes('recentMantras'));
}

async function testSyncMerge() {
  const {
    mergeAchievements,
    mergeJournalEntries,
    mergePracticeEvents,
    mergePracticeLogs
  } = await import('../services/firebase/sync.js');

  assert.deepEqual(mergePracticeLogs({ a: 2 }, { a: 1, b: 3 }), { a: 2, b: 3 });
  assert.equal(mergePracticeEvents([{ id: '1', createdAt: '2026-01-01' }], [{ id: '1', createdAt: '2025-01-01' }, { id: '2', createdAt: '2026-01-02' }]).length, 2);
  assert.equal(mergeJournalEntries([{ id: 'j1', createdAt: '2026-01-02' }], [{ id: 'j1', createdAt: '2026-01-01' }])[0].createdAt, '2026-01-02');
  assert.equal(mergeAchievements({ a: '2026-01-01' }, [{ id: 'b', unlockedAt: '2026-01-02' }]).b, '2026-01-02');
}

async function testFavoritesRecent() {
  const {
    getBrokenContentAssets,
    getFavoriteMantraIds,
    getRecentMantraIds,
    recordBrokenContentAsset,
    recordRecentMantra,
    toggleFavoriteMantra
  } = await import('../js/content-service.js');
  localStorage.clear();
  toggleFavoriteMantra('om-namah-shivaya');
  assert.deepEqual(getFavoriteMantraIds(), ['om-namah-shivaya']);
  toggleFavoriteMantra('om-namah-shivaya');
  assert.deepEqual(getFavoriteMantraIds(), []);
  recordRecentMantra('a');
  recordRecentMantra('b');
  recordRecentMantra('a');
  assert.deepEqual(getRecentMantraIds().slice(0, 2), ['a', 'b']);
  recordBrokenContentAsset('./missing.png', 'Missing image');
  assert.equal(getBrokenContentAssets()[0].context, 'Missing image');
}

async function testProgressJournalAchievementsCounter() {
  localStorage.clear();
  const habit = await import('../js/habit-service.js');
  const journal = await import('../js/journal-service.js');
  const { state } = await import('../js/state.js');
  const { incrementJapa } = await import('../js/counter.js');

  habit.saveSankalpGoals({ daily: 1, weekly: 2, monthly: 3 });
  const result = habit.recordPracticeMala(new Date('2026-07-05T06:00:00'));
  assert.equal(result.dailyGoalAchieved, true);
  assert.equal(habit.getProgressSnapshot(new Date('2026-07-05T07:00:00')).daily, 1);

  const entry = journal.saveJournalEntry({ sessionId: 's1', mood: 'focused', notes: 'n', reflections: 'r' });
  assert.equal(journal.getJournalEntryBySession('s1').id, entry.id);

  state.beads = 0;
  state.malas = 0;
  state.lifetime = 0;
  state.malaGoal = 2;
  state.locked = false;
  incrementJapa(null);
  const counterResult = incrementJapa(null);
  assert.equal(counterResult.malaCompleted, true);
  assert.equal(state.malas, 1);
}

const tests = [
  testContentValidation,
  testExportRestore,
  testSyncMerge,
  testFavoritesRecent,
  testProgressJournalAchievementsCounter
];

for (const test of tests) {
  await test();
  console.log(`ok - ${test.name}`);
}

console.log(`${tests.length} test groups passed`);
