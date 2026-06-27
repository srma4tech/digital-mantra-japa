const LANGUAGES = ['sanskrit', 'hindi', 'english'];

export function normalizeTranscriptLanguage(value) {
  return LANGUAGES.includes(value) ? value : 'sanskrit';
}

export function getTranscriptSegments(mantra, language) {
  const activeLanguage = normalizeTranscriptLanguage(language);
  return (mantra?.timedTranscript || []).map((segment, index) => ({
    index,
    start: segment.start,
    end: segment.end,
    text: segment.text[activeLanguage] || segment.text.english || ''
  }));
}

export function getActiveTranscriptIndex(mantra, currentTime) {
  const time = Number(currentTime) || 0;
  const segments = mantra?.timedTranscript || [];
  const index = segments.findIndex((segment) => time >= segment.start && time < segment.end);
  if (index >= 0) return index;
  return time > 0 && segments.length ? segments.length - 1 : 0;
}

export function getTranscriptLangAttribute(language) {
  return {
    sanskrit: 'sa',
    hindi: 'hi',
    english: 'en'
  }[normalizeTranscriptLanguage(language)];
}
