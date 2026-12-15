# Project LUX — Pilot 01: Written light-language vocabulary comparison
**Cymatic Studio | Exploratory research note | 14 December 2026**

## Question
Do independently authored light-language materials exhibit shared structures or form–meaning correspondences beyond generic human pattern constraints?

## Status
Exploratory written-data analysis, completed. No audio recordings or glyph images were analyzed in this pilot. The sources describe spiritual or constructed vocabularies; neither unplanned production nor independence between authors has been established.

## Sources
1. Nine's Path, Saren-to-English Dictionary (practitioner source): https://ninespath.com/nine/saren-to-english-dictionary/
2. Ferdinand Mels, Shaa’Vihra lexicon (author source): https://spiritfractal.com/shaavihra/
3. Kabamur Taygeta, Light Language (reposted source): https://operationdisclosureofficial.com/2025/01/08/kabamur-taygeta-light-language/

## Method
Fetched page text on 14 December 2026. Extracted uppercase single-form Saren entries preceding an en dash; Shaa’Vihra single written forms in tables headed “Word” or “Shaa’Vihra Word” with pronunciation in the second column; and Taygeta single-form entries following an equals sign. Excluded whitespace-delimited phrases and slash alternatives; retained internal hyphens/apostrophes, then removed punctuation and lowercased. Deduplicated separately within each vocabulary. Alphabetic vowel letters are a/e/i/o/u, not phonetic vowels. Counts represent written types, not occurrence frequency in speech. Variant/table selection may affect results, especially Shaa’Vihra. No independence test or inferential significance claim is made.

## Results
| Vocabulary | Unique normalized forms | Vowel-final forms | Vowel letters / all letters | Mean letters per form | Most frequent two-letter ending |
|---|---:|---:|---:|---:|---|
| Saren | 603 | 85 (14.1%) | 1,577 / 3,538 (44.6%) | 5.87 | -il: 325 (53.9%) |
| Shaa’Vihra | 58 | 33 (56.9%) | 152 / 338 (45.0%) | 5.83 | -ai and -ra: 12 each (20.7%) |
| Taygeta | 51 | 24 (47.1%) | 124 / 261 (47.5%) | 5.12 | -ee: 5 (9.8%) |

712 total source-specific types (not 712 globally unique strings). Across the three pairwise comparisons, exact normalized form overlap counts were 2 (Saren–Shaa’Vihra), 3 (Saren–Taygeta) and 1 (Shaa’Vihra–Taygeta); all are two-letter strings. The common form “lo” has different supplied meanings in all three sources: honor, flow, and man. Another overlapping form is semantically ambiguous; there is no demonstrated consistent mapping across all three.

## Interpretation
Similar vowel-letter proportions are not meaningful evidence of a unique sound system: all sources use Roman-script conventions, shared human articulatory preferences, genre conventions, and possibly shared influences. The marked differences in endings suggest strong source-specific conventions. In particular, Saren’s author explicitly describes the -il ending as recurring; the pilot quantifies that convention, not a newly discovered phenomenon. The data do not support a universal word-for-word dictionary and cannot rule out a different cross-modal association. No matched natural-language control or spontaneous audio was available in this phase.

## Next experiment: consented paired audio + drawing
- Recruit a pilot group of at least 12 independent adult practitioners and a comparable group of non-practitioners; use multiple speakers from different training and language backgrounds. Record affiliation and exposure to other sources. Sample size is feasibility-oriented, not powered for a definitive claim.
- Record ordinary neutral spontaneous speech, spontaneous unfamiliar-syllable improvisation, and (practitioners only) self-described light language. Match duration, room, microphone and instructions as far as possible. Separate speech-like from sung performances and retain recording metadata.
- Randomly assign four target categories (e.g., calm, urgency, joy, sadness) and obtain multiple recordings per category. Capture intended category before recording and keep hidden from listeners.
- Extract F0, pitch variability, rate, pause duration, spectral measures, syllable inventory and sequence entropy. Transcribe with two independent phonetic annotators; assess agreement. Do not use ordinary-language automatic transcription as a ground truth for invented syllables.
- Ask independent blinded listeners to assign the target category; compare accuracy against the 25% balanced four-choice baseline and permutation controls. Use speaker-/source-disjoint evaluation and account for class imbalance. Ask a different group to draw whatever shape they associate with the sound; quantify stroke curvature, intersection, symmetry, visual complexity and compare against shuffled pairs.
- Use non-practitioner improvisation, matched natural speech and acoustically matched nonsense syllables as controls. A cross-modal effect only counts as distinctive if it exceeds matched controls and generalizes to unfamiliar people. Preserve raw data only with consent and appropriate licensing; publish aggregate results and code, not recordings without permission.
- Pre-register primary outcomes and decision thresholds before collecting the confirmatory sample. Do not mistake a Zipf-like distribution or familiar emotional prosody for encoded language. A null result is a result.

## Relevant research
- Link & Tomaschek (2024), glossolalia sequence statistics and phonetic reduction. https://doi.org/10.1177/00238309231163170
- Ćwiek et al. (2022), cross-cultural bouba/kiki correspondence. https://pubmed.ncbi.nlm.nih.gov/34775818/
- Monaghan & Aravamuthan (2026), spontaneous drawing in response to novel words. https://doi.org/10.3758/s13423-026-02864-0
- Blasi et al. (2016), sound–meaning biases across languages. https://doi.org/10.1073/pnas.1605782113
- Changizi et al. (2006), shared visual sign contour configurations. https://doi.org/10.1086/502806
- IONS (2026), non-religious glossolalia study announcement (research in progress): https://noetic.org/blog/share-your-light-language-experiences-in-the-ions-non-religious-glossolalia-study/

## Reproduction notes
Save the full rendered page text or Markdown from each source, without redistributing their vocabularies. For Saren match the first field of lines with pattern `^[A-Z]+(?:[-’'][A-Z]+)* – `. For Taygeta capture the final field of lines with pattern `^[^=]+ = [A-Z]+(?:[-’'][A-Z]+)*[[:space:]]*$`; for Shaa’Vihra parse first-column canonical forms from qualifying Markdown tables, skipping alternative spellings and reverse lookup tables. Then normalize lowercase ASCII letters only, deduplicate per source, calculate vowel-final count, vowel-letter proportion, mean length, pairwise set intersections, and two-letter suffix counts. Because the sites are mutable, future fetches may produce different sample counts.
