# Content Validation Report

Validation date: 2026-07-11.

## JSON Validation

| Area | Result |
|---|---|
| `content/index.json` | Valid JSON |
| `content/festival.json` | Valid JSON |
| `content/mantras/*.json` | Valid JSON |
| `content/quotes/daily-quotes.json` | Valid JSON |
| `content/reflections/daily-reflections.json` | Valid JSON |
| ZIP JSON files | None supplied |

## Required Fields

Validated for existing content:

- `id`
- `title`
- `file`
- `category`
- `deity`
- `audio.file`
- `image.file`
- `transcript`

Result: no required-field errors found in imported or existing active content.

## IDs, Slugs, Categories, Deities

| Check | Result |
|---|---|
| Missing mantra IDs | None |
| Duplicate mantra IDs | None |
| Duplicate slugs | None |
| Index/content ID mismatch | None |
| Category consistency | No errors |
| Deity consistency | No errors |

## Asset References

| Asset type | Present | Missing | Notes |
|---|---:|---:|---|
| Mantra audio | 10 | 10 | Phase 1 ZIP supplied 10 MP3 files |
| Mantra images | 20 | 0 | Mapped to existing deity images |
| Festival images | 7 | 0 | Existing festival image references valid |
| Service worker assets | 95 | 0 | All cache entries exist |

## Imported Audio Duration Verification

Durations were estimated from MP3 frame headers and written to the matching content metadata.

| Mantra ID | File | Estimated duration |
|---|---|---:|
| `gayatri-mantra` | `gayatri-mantra.mp3` | 14s |
| `hanuman-chalisa` | `hanuman-chalisa.mp3` | 582s |
| `hare-krishna-mahamantra` | `hare-krishna-mahamantra.mp3` | 30s |
| `mahalakshmi-mantra` | `mahalakshmi-mantra.mp3` | 1982s |
| `mahamrityunjaya-mantra` | `mahamrityunjaya-mantra.mp3` | 20s |
| `navarna-mantra` | `navarna-mantra.mp3` | 341s |
| `om-namah-shivaya` | `om-namah-shivaya.mp3` | 10s |
| `om-namo-bhagavate-vasudevaya` | `om-namo-bhagavate-vasudevaya.mp3` | 217s |
| `saraswati-gayatri` | `saraswati-gayatri.mp3` | 1183s |
| `vakratunda-mahakaya` | `vakratunda-mahakaya.mp3` | 113s |

## Transcript Validation

| Check | Result |
|---|---|
| Transcript arrays exist | Pass |
| Duplicate transcript IDs | None found |
| Invalid start/end timing | None found |
| Overlapping transcript timing | None found |
| Missing Sanskrit/Hindi/English segment text | None found |
| Caption compatibility | Pass for existing timed segments |
| Accessibility compatibility | Pass for existing multilingual text |

## Transcript Coverage Warnings

The ZIP did not include new transcript files. Existing transcripts remain valid, but several imported audio files are longer than the current transcript timing coverage:

- `hanuman-chalisa`: transcript covers 420s of 582s audio
- `hare-krishna-mahamantra`: transcript covers 20s of 30s audio
- `mahalakshmi-mantra`: transcript covers 10s of 1982s audio
- `navarna-mantra`: transcript covers 12s of 341s audio
- `om-namo-bhagavate-vasudevaya`: transcript covers 8s of 217s audio
- `saraswati-gayatri`: transcript covers 18s of 1183s audio
- `vakratunda-mahakaya`: transcript covers 14s of 113s audio

## Remaining Missing Audio

The following existing mantra records still reference audio files that were not supplied in Phase 1:

- `bajrang-baan`
- `durga-saptashloki`
- `ganesh-gayatri`
- `hanuman-ashtak`
- `krishna-gayatri`
- `rudrashtakam`
- `shiva-gayatri`
- `shiva-tandava-stotram`
- `vishnu-gayatri`
- `vishnu-sahasranama-selected`

These remain graceful-fallback cases.

## Validation Result

No blocking content errors were found after import.

Warnings remain for partial audio coverage and missing Phase 1 audio for 10 existing mantras.

