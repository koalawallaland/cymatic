# CYMATIC / GENESIS · Research protocol v0.2
**Study 001: The Bioelectric Genome** | 2026-12-04 | Exploratory, not preregistered
**Research setting:** computational secondary analysis of public, de-identified expression data. No human recruitment, intervention, personal genome analysis, or clinical recommendations.

## Question and scope
Do a small set of genes related to intercellular communication, ionic gradients, mechanosensation and developmental regulation change during human epidermal wound repair? RNA abundance is not channel conductance, voltage, anatomical regeneration or causation. Study 001 is a feasibility pilot, not a discovery claim.
The eight candidates were specified in the preceding concept discussion before calculating results: GJA1, GJB2, KCNJ2, SCN5A, ATP1A1, PIEZO1, YAP1, WNT3A. No confirmatory claim or p-value threshold was registered prospectively.

## Data provenance
- Data: [GSE137897](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE137897), deposited by Landén, Deng, Li and Cheng; 1,170 cells from nine reported individuals.
- Processed read counts and sample series matrix were downloaded 2026-12-04 from the source URLs in `pilot.json`; SHA-256 hashes recorded. Raw reads are not redistributed.
- The 23,878 unique gene labels and 1,170 unique sample titles match the deposited count header exactly. The data's one “Acute” spelling is consolidated with “Acute wound.”
- Nine title prefixes are used as inferred donor identifiers; the series reports nine individuals but no explicit donor field in the series matrix. H1, H2, H4 have both intact and acute samples. H3 has acute only, PU3 has intact and chronic samples; the primary healthy-intact group excludes PU3. The chronic group includes five PU prefixes. Healthy intact and acute groups include three and four H prefixes, respectively.
- All deposited cells were retained in the primary analysis. Library depth ranged from 17,178 to 11,703,088 reads; median 676,009.5. A depth-restricted sensitivity removes the lowest 10%. An exploratory gate requiring read detection of any two of KRT5/KRT14/KRT1/KRT10 retained all cells and is therefore uninformative. No cell-type-specific conclusion is made.
- Matrix metadata labels all donors male; extrapolation to other populations is not justified. Other differences (age, donor context, batch, anatomical site, cell composition, disease severity) may confound contrasts. We do not publish individual metadata.

## Statistical method
1. Aggregate raw reads by inferred donor and wound condition, summing across all deposited cells with that label. Exclude donor-condition subsets with fewer than 10 retained cells.
2. Normalize each aggregated gene count to counts per million using the total count across every gene row in that group. Transform to log2(CPM + 1).
3. Compute equally weighted means over donor groups separately for healthy intact, acute and chronic. These are descriptive; healthy–chronic is not a randomized comparison.
4. Primary exploratory contrast: paired acute minus intact transformed expression, across matching healthy donor prefixes. Compute each gene's mean paired difference, positive/negative pair count, and leave-one-pair-out mean range.
5. Enumerate all sign flips of the paired differences for a two-sided mean-based exact test, assuming exchangeability of signs under the null. Correct the eight p-values via Benjamini–Hochberg. With three paired groups, the test cannot reach conventional significance even if all signs align; q-values do not validate effects.
6. Repeat with depth restriction and the attempted marker sensitivity. Retain null results and describe selection/normalization limitations. Pseudobulk here is simple library-normalized descriptive aggregation, not a full count-model analysis; next study should use true donor-level metadata and an appropriate paired differential count model.
7. Archive code, aggregate outputs and version, not individual records or local input files. No model-generated gene expression is mixed with measured RNA.

## Results and next experiments
GJB2 (+1.7606), GJA1 (+0.6785) and SCN5A (+0.4218) had positive changes across all three pairs, while WNT3A (-1.3543) had three negative changes. GJB2 and WNT3A changes retained directions after removing the lowest-depth 10%; the same was true of GJA1. No q-value was below 0.05. SCN5A has very low expression in intact samples; a large relative shift can reflect sparse measurements. PIEZO1 was near zero. All eight results are available in `pilot.json`.
A candidate is a question, not a point of intervention. The marker gate did not identify a cell subtype; use author-assigned cell labels or independently validated annotation in follow-up.

## Independent-cohort metadata preflight (Study 001B)
The public GSE241132 cell metadata was downloaded and checked. It contains 58,823 unique sample/barcode records across three author-labeled donors and four fully matched timepoints, with 10 broad cell-type labels and 27,908 keratinocytes. Donor-average keratinocyte fractions among deposited cells are 45.186% (intact), 70.724% (day 1), 39.481% (day 7), and 34.064% (day 30). These describe sampled cells, not tissue proportions; the pattern underscores composition confounding. The preflight was metadata-only; the subsequent count analysis below now tests the candidate panel. No statistical replication is claimed. See validation-preflight.json and validation_preflight.py for hashes, aggregate counts and reproduction.
 
## Study 001B — independent-cohort expression analysis (2026-12-04)

Design set before opening gene-level results, after the exploratory pilot; not formally preregistered. Primary: day 1 vs intact in all author-labeled keratinocytes, same eight candidates, three explicitly paired donors. Secondary/descriptive: day 7/30 vs intact, all annotated singlets, Bas-I and pooled Spi-I/Spi-II; minimum 50 cells in each donor-condition group. Exact paired mean sign-flip p-values, BH over the eight genes separately per population; no inferential claims for sensitivity timepoints. Descriptive near-zero tolerance |Δ| < .05. Compare pilot directions only, not formal cross-study equivalence. Five nonpanel genes matched by nearest baseline log2(CPM+1) per candidate without reuse (observed at baseline in at least one donor); these are abundance-matched context, not validated negative controls.

- Downloaded all 12 individual GEO 10x sample ZIPs (total ~740 MiB); recorded source links, checksums, sizes, metadata and pilot hash, and versions in validation.json. Original publication: https://pubmed.ncbi.nlm.nih.gov/39729995/.
- 65,521 unique within-sample matrix barcodes, of which all 58,823 deposited annotated singlets matched by exact prefix-stripped sample/barcode. Excluded the 6,698 unannotated matrix cells. All 27,908 keratinocytes retained; counts by day: 5,194 / 11,129 / 6,447 / 5,138.
- Cross-check: 199 exact matches between metadata nCount_RNA and raw matrix UMI totals; all 58,823 metadata counts ≤ raw count, sample Pearson correlations 0.998225–0.999743, median metadata/raw ratios 0.897349–0.944474. Cause not proven; do not equate processed counts with raw matrix counts. Calculated total from all gene-expression rows in raw 10x matrices, collapsed duplicated gene symbols preserving library totals; confirmed feature symbols consistent across all files. No private or per-cell data exported.
- Sum UMI by sample and label; normalize with all-feature library totals to log2(CPM+1). Equal donor weighting and paired deltas; record direction counts, leave-one-donor-out bounds, detection, total panel UMIs and donor means at each timepoint. Entire pipeline rerun twice with identical expression summaries.
- GJB2 +3.562763 and ATP1A1 +1.327820: 3/3 positive pairs, both concordant with pilot and with basal and spinous sensitivities. GJA1 −1.038004, KCNJ2 −0.560513, YAP1 −0.469730 reverse pilot direction; 0/3 positive pairs. WNT3A −0.123519 (2/3 negative, weak concordance) is not robust across sensitivity groups; PIEZO1 +0.254378 is exploratory (pilot near zero); SCN5A +0.026780 with 2 intact and 13 day-1 keratinocyte UMIs is very sparse. No primary q < .05; three paired donors imply exact p ≥ .25. GJB2 day 7 Δ +3.727634, day 30 +0.982910; ATP1A1 +1.074429 and +0.097140. Strong priorities for further validation, not established targets.
- Limitations: pilot selection mixed cells and inferred donor IDs, different technology and sampling times; 10x relative RNA counts do not measure protein/channel activity. Annotated keratinocytes and subtypes remain heterogeneous; composition, QC, library size, donor context and therapy history may influence conclusions. Larger donor cohort and matched cell state required for confirmation.

## Program workstreams and acceptance gates
- **Human validation next:** seek a larger independent donor cohort with comparable wound stages and cell labels; freeze analysis and use appropriate paired count models and power planning. Study 001B completed descriptive independent-cohort analysis but cannot support significance.
- **Comparative biology:** GSE243225 and other published species datasets; harmonize orthology and match cell type and stage. Preserve one-to-many mappings, avoid pooled cross-species counts; compare within-species effects then pathway-level concordance. Existing axolotl descriptive replot uses published aggregate counts, no new independent-limb significance tests.
- **Gene atlas / variant research:** pin reference assembly and annotation releases; integrate GTEx tissue expression/eQTL, Ensembl transcript and VEP annotations, gnomAD population frequencies, ClinVar evidence status and Open Targets associations. Fine-mapping/colocalization supports prioritization, not proof of causality. No remote queries containing personal variants by default.
- **Virtual cell:** model `google/cellgemma-e4b`, pin revision and official preprocessing. Start with a supported human reference cell context and held-out experimental perturbation dataset (e.g., Arc's Virtual Cell Challenge). Verify that the evaluation condition is not in training; if uncertain label overlap and do not claim independent validation. Compare observed changes, predictions and population-mean / zero-change baselines with RMSE, MAE, Pearson correlation, and sign agreement. Use multiple perturbations and biological replicates, not gene rows as independent donors. The browser scorer is operational, but CellGemma inference has NOT been run as part of this release.
- **Epigenetics:** choose a tissue- and stage-matched ATAC/RNA resource; check assay compatibility, covariates, peak-to-gene evidence and donor-level design. Test transient versus persistent marks across time, not "memory" from cross-sectional correlation alone.
- **Bioelectric model:** only integrate statistically/experimentally supported relationships. Gene expression cannot be mapped directly to conductance or volts absent calibrated measurements. Retain reduced MORPHOSPACE model as conceptual simulation until independent electrophysiology calibration.
- **Personal genomics:** separate offline file inspector; no personal files accessed, stored or committed. Future offline annotation must match reference build, allele orientation, multi-allelic normalization and reference-database version. Consumer genotyping and unsupported variants require confirmation for any clinical interpretation. No shared genome or medical advice.

## Reproduction
From the GENESIS directory: `python -m pip install numpy` then `python analyze.py --download --out pilot.json` (Python 3.11+). Files are cached beneath data/; do not commit input files. Compare source SHA-256 and output results. Run with Python 3.11+ (uses hashlib.file_digest). Open the web dashboard on a local static HTTP server to load JSON. Private inspector is standalone HTML and can open offline. This code requires only NumPy for analysis.
## References
- GSE137897: https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE137897
- Human temporal wound atlas: https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE241132
- Multispecies atlas: https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE243225
- Squair et al., 2021, donor-aware scRNA analysis: https://doi.org/10.1038/s41467-021-25960-2
- Sousounis et al., 2020, axolotl limb patterning, Table 1: https://doi.org/10.1387/ijdb.200114jw
- Planarian early bioelectric signaling: https://pmc.ncbi.nlm.nih.gov/articles/PMC6401388/
- CellGemma technical report: https://storage.googleapis.com/deepmind-media/gemma/cellgemma-report.pdf
- CellGemma inference: https://gemma.ai/models/cellgemma/inference/
- Arc: https://arcinstitute.org/virtual-cell-initiative
- GTEx: https://gtexportal.org/
- ENCODE: https://www.encodeproject.org/
- Open Targets: https://platform.opentargets.org/
- Ensembl VEP: https://www.ensembl.org/info/docs/tools/vep/index.html
