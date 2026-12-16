# Calculation methodology

This reference owns the current calculation and interpretation rules for the canonical Events experience, individual player analytics, Signals and Compare. Worked examples are illustrative unless identified as recorded data. All calculations use unrounded intermediate values unless the source workbook or generated data already contains rounded values.

**Documentation:** [README](README.md) · [Design system](DESIGN.md) · [Calculation methodology](METHODOLOGY.md) · [Audit and improvement record](AUDIT.md)

## Contents

- [Reading the statistics](#reading-the-statistics)
- [Player scores](#player-scores)
- [Descriptive KPI glossary](#descriptive-kpi-glossary)
- [Performance signals and attention](#performance-signals-and-attention)
- [Event analytics](#event-analytics)
- [Aggregation and interpretation](#aggregation-and-interpretation)
- [Compare workspace methodology](#compare-workspace-methodology)
- [Maintenance](#maintenance)

## Reading the statistics

| Layer | Question | Unit |
| --- | --- | --- |
| Recorded result | What happened? | Points, quests, rank, counts |
| Performance score | How well did a player perform? | 0–100 |
| Classification | Were expectations met? | Five tiers or Not rated |
| Performance signal | How did performance change? | Percentage points (pp) |
| Attention group | What might leadership do? | Action category |

A percentage is a ratio multiplied by 100. A percentage-point change subtracts two percentages: 60% to 75% is +15 pp, or +25% relative growth. Score changes are differences on a normalized scale and may exceed the display cap when calculated on uncapped values.

**Scopes:** individual statistics use included canonical player rows after identity matching and scoring exceptions. Collective event statistics use original account-level rows, including excluded individual results. An account entry is not necessarily a unique player. Historical membership rosters are not available.

## Player scores

### Eligibility and notation

Let E be the eligible results in the assessment period (nonnegative points and positive event minimum). Let W be the applicable participation window. For each event i, P_i is player points, M_i is minimum requirement, A_i is the mean points of valid recorded alliance rows, and Q_i is player completed quests.

All-time requires at least three eligible results and W begins at the first eligible result. Recent requires at least three historical eligible results and two within the fixed last three recorded alliance events; W is those three events, not the player's last three participations. The recent event window is shared by all players in Compare, even when their eligible results differ. Missing events within the applicable window reduce recorded participation; actual membership dates are unknown. Players with no eligible recent result are excluded from the recent list.

Quest completion requires at least 15 valid started quests; quest efficiency requires at least 15 comparable completed quests. All six metrics must be comparable for Overall. No missing result is imputed as a zero score.

### Raw metrics and normalization

| Metric | Raw calculation (%) | Example | Score |
| --- | --- | --- | --- |
| Requirement met | 100 × count(P_i ≥ M_i) / count(E) | 4 of 5 = 80% | 80 |
| Event participation | 100 × eligible results in W / count(W) | 5 of 6 = 83.33% | 83.33 |
| Quest completion | 100 × sum(valid completed) / sum(valid started) | 48 of 50 = 96% | 96 |
| Points contribution | 100 × sum(P_i) / sum(A_i) | 12,000 / 10,000 = 120% | 80 |
| Quest efficiency | 100 × sum(P_i for comparable quest rows) / sum(Q_i × alliance PPQ_i) | 9,600 / 8,000 = 120% | 80 |
| Requirement attainment | 100 × mean(P_i / M_i) / mean(A_i / M_i) | 144% / 120% = 120% | 80 |

Alliance PPQ_i is the sum of points divided by the sum of completed quests on valid nonnegative-point rows with positive completed quests. For player quest completion, started and completed must both be nonnegative and completed must not exceed started. Quest efficiency has its own comparable-row rule, and does not require the started count to be valid.

Reliability metric scores = clamp(raw percentage, 0, 100).
Contribution metric scores = clamp(raw percentage × 100 / 150, 0, 100).

The benchmark itself (100%) yields 66.67 points; 150% yields 100; 180% also displays 100. Aggregate the raw metric across matched events before applying the cap.

### Worked combined score

Using the six example scores above:

- Reliability = (80 + 83.3333 + 96) / 3 = 86.4444.
- Contribution = (80 + 80 + 80) / 3 = 80.
- Overall = (86.4444 + 80) / 2 = 83.2222 (display 83.2).

All six metrics have equal weight in Overall. Absolute average requirement attainment is a separate percentage: for event attainments 90%, 110%, 120%, 180%, 220%, the mean is 144%. Do not confuse that value with the relative requirement-attainment score of 80 in the example.

### Classification decision tree

Classification is not a banding of Overall. The decision tree uses absolute expectations first, then relative contribution to distinguish higher tiers. Not rated indicates insufficient comparable evidence, not a zero score or below-expectations classification.

1. If eligibility or any of the six scores is missing: Not rated.
2. Check the Reliable baseline: Reliability ≥80, absolute average attainment ≥100%, requirements met ≥2/3.
3. If baseline passes, check Elite first (R ≥95, C ≥90, met ≥90%), then Strong (R ≥90, C ≥75, met ≥80%), otherwise Reliable.
4. If baseline fails, check severe thresholds: R <60 OR absolute attainment <60% OR met <1/3. If any apply, Underperformer; otherwise Inconsistent.

The worked combined example meets the Reliable baseline (R 86.44, absolute attainment 144%, met 80%) but not Strong (R <90), so it is Reliable. A high Contribution score cannot compensate for failure of the absolute baseline. Low relative Contribution alone cannot produce a below-expectations classification.

## Descriptive KPI glossary

| KPI | Formula / interpretation |
| --- | --- |
| Player total | Sum of included points in selected period |
| Events participated | Count of included result rows, including recorded zero points |
| Average / event | Total / included result count; recent calculation uses valid nonnegative points |
| Average points / quest (player) | Arithmetic mean of recorded per-event PPQ, including zero; recent calculation ignores invalid/negative PPQ. Not the pooled efficiency score. |
| Best event rank | Lowest recorded numeric rank; recent uses positive valid ranks |
| Attainment (%) | Mean of 100 × P_i / M_i over eligible results; historical display requires three eligible results |
| Placement achievements | Counts of mutually exclusive ranks 1, 2–3, 4–5, 6–10 |
| Recorded events | Count of event sheets |
| Average alliance points | Mean of reported event point totals |
| Average placement | Mean of valid recorded ordinal ranks, lower is better |
| Average requirement met | Mean of event-level completion rates, each event equally weighted |
| Alliance quest efficiency (existing Events UI) | Generated event PPQ: recorded points / recorded completed quests, rounded to one decimal; overview averages event PPQ values |
| Requirement completion (existing Events UI) | 100 × rows meeting event minimum / all recorded event rows |
| Latest points change | 100 × (latest reported points − previous reported points) / previous reported points; unavailable if denominator zero |
| Latest requirement-rate change | Latest rate minus previous rate, in pp |

Example: a player has event PPQ values 150, 180 and 0. Descriptive average = (150+180+0)/3 = 110, not 165. An included zero-point result counts; a missing event does not. The Players directory now focuses on performance scores, while descriptive recorded statistics remain on player profiles. The all-time descriptive PPQ uses the recorded event-level average. Existing all-time source rounding remains unchanged.

For collective averages, two events with 80% and 60% completion have mean 70%, even if their recorded row counts differ. This is intentionally different from pooling all rows.

### Players directory ranking

Both periods rank all players with comparable Overall scores by unrounded Overall descending, then name and ID. Missing Overall scores receive no rank. The directory displays Overall, Reliability, Contribution, absolute average requirement attainment, included event count and classification alongside rank and name. Available dimension scores can still be shown when Overall is unavailable, consistent with the player profile. Filtering and alternative sorting preserve the period-wide rank; unavailable sort values remain last and pagination follows sorting. Classification sorting uses ordinal tier order. No Dashboard eligibility restriction is applied to the directory.

## Performance signals and attention

Baseline = previous three recorded alliance events, all three eligible for the player; missed events are not skipped to find an older eligible result. Latest = the latest recorded alliance event. Compare each raw metric on its normalized scale before capping Contribution; baseline quest thresholds are 15, latest thresholds five. Missing latest result can generate an exception, not an aggregate score.

For each metric, delta = latest normalized value − baseline normalized value. Continuous changes ≥10 pp in magnitude are significant, 5 to <10 minor; any binary requirement/participation status change is significant.

| Metric | Overall weight | Aggregate signal weight | Example delta |
| --- | ---: | ---: | ---: |
| Requirement met | 1/6 | 1/6 | +20 |
| Participation | 1/6 | 1/6 | 0 |
| Quest completion | 1/6 | 1/6 | −5 |
| Points contribution | 1/6 | 1/8 | +12 |
| Quest efficiency | 1/6 | 1/4 | +8 |
| Requirement attainment | 1/6 | 1/8 | +12 |

Reliability delta = (20 + 0 − 5)/3 = +5 pp.
Volume delta = (12 + 12)/2 = +12 pp.
Contribution delta = (12 + 8)/2 = +10 pp.
Aggregate = (5 + 10)/2 = +7.5 pp.

This is Improving for a player meeting expectations, or Recovering for one below expectations. At ≤−5 pp the corresponding labels are Declining or Deteriorating; strictly between −5 and +5 they are Stable or Below expectations. All six deltas must be finite. **The signal is not the difference between two displayed Overall scores**, because weights and capping differ. For example, a Contribution metric moving from 150% to 180% of its matched benchmark has normalized values 100 and 120, displayed scores 100 and 100, displayed score change 0 pp, and uncapped metric signal +20 pp. The metric tooltip distinguishes the two changes; this is not a +20 pp aggregate signal.

The four Signals KPIs count every comparable aggregate independent of classification: assessed = improving + stable + declining. The attention centre uses the recent player population (at least one eligible result in the latest three recorded alliance events), not verified membership. It requires both a comparable recent classification and aggregate signal. Unavailable takes precedence over stable: stable requires both assessments to be comparable and a signal strictly between −5 and +5 pp, regardless of which rated classification applies. The four groups plus stable and unavailable reconcile to the recent population. Neither excluded group establishes that a player needs no support. Its four groups combine direction with meets/below expectations as specified in the README. A zero-point exception is a recorded zero result; a missed-event exception requires prior eligible results and no latest recorded result. Exceptions are context, not extra metric counts.

## Event analytics

The shared `eventAnalytics(event)` function supplies the following metrics for the consolidated event-detail intelligence modules. There is deliberately no composite event score or membership participation estimate.

### Event outcome

Reported points, placement, levels, reward and minimum requirement are source metadata (reward remains on the event object). Reconstructed recorded points are the sum of valid nonnegative account-row points. Reported minus reconstructed points is a diagnostic, not a correction. Placement depends on opponents and must not be interpreted as a pure internal performance metric.

### Engagement

| Metric | Calculation |
| --- | --- |
| Recorded entries | All original result rows |
| Valid point entries | Rows with finite nonnegative points |
| Active scoring entries | Valid rows with points >0 |
| Zero-point entries | Valid rows with points =0 |
| Active / zero share | Respective count / valid point entries ×100 |
| Requirement met count | Valid rows with points ≥ positive event minimum |
| Requirement completion | Met count / valid point entries ×100; unavailable without positive minimum |

Active share is the share of **recorded valid entries**, not the share of all alliance members. Invalid point records are counted separately.

### Execution

| Metric | Calculation |
| --- | --- |
| Valid started / completed quests | Sums across rows where both values are nonnegative and completed ≤ started |
| Quest completion | 100 × valid completed / valid started; unavailable if denominator zero |
| Quest efficiency | Sum of points / sum of completed quests on valid point rows with positive completed counts |
| Efficiency quest volume | Sum of completed quests in that same efficiency population |
| Invalid quest rows | Rows excluded from quest-completion calculation |

Efficiency is independent of the validity of the started field; positive completed counts can still provide useful efficiency evidence. It is not necessarily derived from the same population as quest completion. Preserve original values and flag exclusions rather than repairing inconsistent records by assumption.

### Contribution

| Metric | Calculation |
| --- | --- |
| Average points | Reconstructed points / valid point entries |
| Median points | Middle of sorted valid points (mean of middle two for even count) |
| Requirement attainment | 100 × average points / positive event minimum |
| Top 10 share | Sum of largest 10 valid row scores / reconstructed points ×100 (all available if fewer than 10) |
| Top 20% share | Sum of largest ceil(0.20 × valid point entries) scores / reconstructed points ×100 |

Both concentration measures include zero entries in the population denominator where applicable. Concentration uses account rows, not merged identities; ties at the boundary have equal points and do not change the share. A zero total makes shares unavailable. Do not equate lower concentration automatically with better performance.

### Attainment distribution

Each recorded row belongs to exactly one band; calculate both entry counts and recorded point sums per band. Use unrounded point-to-minimum comparisons.

| Band | Rule |
| --- | --- |
| Zero points | P = 0 |
| Below 75% | 0 < P < 0.75 × M |
| 75–<100% | 0.75 × M ≤ P < M |
| 100–<150% | M ≤ P < 1.5 × M |
| 150–<200% | 1.5 × M ≤ P < 2 × M |
| 200% or more | P ≥ 2 × M |
| Unavailable | Invalid points, or positive points without a valid positive minimum |

All bands sum to recorded row count; band point totals sum to reconstructed valid points. Invalid point values do not contribute to any band point sum. Zero remains identifiable even when minimum is unavailable.

### Worked event example: November 2026 (recorded data)

- Reported and reconstructed points: 274,910; discrepancy 0.
- 135 recorded entries, 120 active, 15 zero; active share 88.89%.
- 90 met the 1,800-point minimum; Requirement met = 90/135 ×100 = 66.67%.
- Average points = 274,910/135 = 2,036.37; median 2,150.
- Mean requirement attainment = 2,036.37/1,800 ×100 = 113.13%.
- Top 10 share 15.72%; top 20% (27 entries) share 34.76%.
- Bands in ascending order: 15, 16, 14, 63, 19, 8, 0 (unavailable), totaling 135.
- All 135 quest rows are valid after the 12 December 2026 workbook correction. Quest completion is 1,554 / 1,555 = 99.94%; efficiency on the separate completed-quest population is 176.90 points/quest.

### Dated data-quality observations and analytical limits

Before the 12 December 2026 workbook correction, the nine events contained 16 inconsistent quest rows and January had a +90-point reported-versus-reconstructed discrepancy. After correction, all 1,191 account entries have valid point and quest values and all nine reported totals reconcile. Twelve rows have genuinely incomplete quests (12 uncompleted quests in total); six events have completion below 100%, ranging from 99.73% to 99.94%, and the other three have 100%. All nine events have level 18. Quest completion has limited but nonzero differentiation; coverage must accompany it. These dated observations are not invariants of future datasets.

For event comparison, use absolute count differences, percentage-point differences for shares, relative changes for points when the baseline is nonzero, and rank improvement as baseline rank minus selected rank. Compare reported totals with reported totals and reconstructed with reconstructed. No causal inference or waterfall attribution is implemented yet. A future mathematical decomposition must use a consistent row population, disclose residuals and reconcile to the selected points total.

## Aggregation and interpretation

### Event-level scope

The event detail presents a four-KPI recorded-results strip (reported points, placement, levels completed, minimum requirement), with reward in the section heading, followed by three core descriptive metrics per dimension, not normalized scores. Collapsed Additional event analysis (the shared contribution profile and requirement attainment distribution) appears before Player results. Collapsed data quality remains below the table. Attainment-band percentages use all recorded entries, including unavailable rows. The expandable data-quality panel reports source versus reconstructed totals and excluded rows.

### Event-period aggregation

The overview uses the same eventAnalytics values as the event detail. Each period mean excludes unavailable event values and weights each remaining event equally. Historical lines break at unavailable values. Bounded shares use 0–100% axes; attainment is uncapped. Concentration remains descriptive. The fixed results table includes reported points and source placement alongside validated metrics.

### Distribution denominators

The independent Contribution distribution selector defaults to the latest event. Entry shares divide each band count by all recorded account entries; point shares divide each band's valid reconstructed points by total reconstructed valid points (unavailable if zero or missing). The unavailable band may contain valid points if the event minimum is invalid. The 150%-or-more share uses the two upper bands divided by valid point entries and requires a positive minimum. Concentration is descriptive, not an outcome rating. The event detail uses the same contribution profile and requirement attainment distribution, fixed to the viewed event, with independent Entries / Points selection and separate data-quality diagnostics. The overview does not expose benchmark comparisons or driver decomposition.

### Historical series and sorting

The Events overview presents eventAnalytics through a shared assessment-period selector and two independent historical metric selectors embedded in the six KPI buttons, plus contribution and attainment distribution. The old analysis route redirects to the overview. History sorting uses unrounded values, newest-first tie breaks and missing values last. Chronological trends use line charts with visible markers and gaps at unavailable observations. Bars represent attainment-band distributions.

### Shared event analytical dimensions

The Events overview and Event detail use the same semantic dimensions as player analysis, but event metrics are descriptive and not normalized player scores. Reliability comprises requirement met, active scoring share and quest completion. Contribution comprises average points per valid entry, quest efficiency and requirement attainment. Event outcome includes reported alliance points and placement. Median points and concentration remain neutral supplementary statistics; their selected-event statistics are available in Contribution distribution on Events. The overview has two independent dimension charts and a fixed event-by-event results table. Visual encodings, including neutral reference thresholds and comparison subject colors, are defined in [DESIGN](DESIGN.md#semantic-colors). Active scoring share is not membership participation. No composite event performance score is introduced. All-time and Last 3 events overview KPIs are arithmetic means of available event-level metric values, not pooled ratios across all account rows. Event comparison tooltips state each metric's denominator, including the distinct quest efficiency population; shared scales are per metric, not normalized scores.

### Alliance-level aggregation

Recorded-results statistics use all recorded events; average reported points excludes unavailable totals, and best placement is the lowest positive finite recorded placement. The Performance overview uses equal-weighted finite event-level values per metric for All-time or the latest up to three recorded events, with available-event counts displayed separately. Latest event uses only the newest recorded event and does not backfill unavailable values. No metric is normalized into a score. Historical development charts always span the complete event series, including gaps, and are integrated directly into each dimension's metric group. Selecting a metric button changes only the selected historical series, not the assessment period. The fixed results table sorts unrounded values, with unavailable values last and newest-first tie breaks. Contribution and attainment distribution are integrated in Events; the same distribution component and quality diagnostics remain in event details. Underlying event metric formulas remain unchanged.

The Events overview and the Additional event analysis disclosure on Event details share one distribution renderer. The detail has no event selector and retains an independent Entries / Points preference for each viewed event. The distribution renderer does not compare events. The shared Alliance development component separately compares the latest and immediately preceding recorded events. Dedicated event-to-event comparison is available in Compare.

### Alliance development and Dashboard pulse

Alliance development uses the reported alliance totals and positive integer placements from eventAnalytics. For points, latest-event change = 100 × (latest − preceding) / preceding, provided both values exist and preceding points are positive. All-time best is the maximum valid nonnegative reported total. For placement, improvement = preceding numerical rank − latest numerical rank; positive is better (Up N places), negative is worse (Down N places), and zero is Unchanged. Best placement is the minimum valid positive integer rank. If tied, display the most recent tied event and the number of tied events. Latest and previous refer to the actual last two recorded events; missing values are not backfilled. Charts retain chronological gaps. These descriptive results do not contribute to player scores.

The Dashboard Recent requirement attainment chart shows up to five recorded events in chronological order. Each value is eventAnalytics.requirementAttainment = 100 × reconstructed valid points / (valid point entries × positive event minimum). Valid zero-point entries are included; invalid point records are excluded. If there are no valid point entries or the minimum is missing or nonpositive, attainment is unavailable. The value is uncapped: 125% means mean points are 25% above the event minimum, not that 125% of players met it. The chart's 100% reference is interpretive only and does not change any score. See [DESIGN](DESIGN.md#dashboard) for presentation.

The Dashboard pulse uses buildPerformanceSignals and signalOverviewCounts without a separate calculation: comparable aggregate signals of at least +5 pp are improving, at most −5 pp declining, and strictly between these limits stable. Assessed is the sum of those three groups; unavailable is the remainder of baseline-qualified entries. The fixed latest-event versus previous-three scope is independent of the Dashboard player assessment selector.

### Attainment and coverage

The player Requirement attainment history displays 100 × points / event minimum for eligible recorded results, with a 100% threshold and change against the previous eligible recorded result in pp. It is not the share meeting the minimum or the normalized Contribution score. Player rating coverage = rated players / selected directory population; signal coverage = comparable aggregate signals / baseline-qualified players. Show unavailable counts and denominator explicitly; neither ratio contributes to scores. Latest-event quest completion displays the existing valid-row result and the count of excluded inconsistent quest rows. Event detail point-derived metrics disclose invalid-point exclusions where applicable. These are presentation and interpretation changes only.

## Compare workspace methodology

Player comparison consumes profileSelectedPeriod and existing classification rules, without modifying eligibility, weights, caps or matched alliance benchmarks. All selected subjects use the same selected period; coverage counts are disclosed. The recent alliance window is identical, while all-time starting events and individual eligible results may differ. Normalized score differences are Player A minus Player B in score points. The slot labels identify the calculation order, not a performance classification. Adjacent swapping changes slot assignment and difference direction, not the underlying calculation. The labelled radar displays all selected subjects’ exact normalized percentages at each metric axis; underlying values and evidence are available in metric tooltips. The same shared period updates the integrated Metric comparison card's Overall scores, existing performance classification labels, eligible-event counts, Overall difference and six radar axes, and the recorded results table. Compare does not display separate aggregate dimension tiles; Overall continues to use the established dimension scores. Recorded results use the same selected period and remain descriptively separate from normalized scores. Compare players: the shared All-time / Last 3 events toggle scopes both Metric comparison and Recorded results. All-time uses unchanged generated player totals/averages; recent uses recorded rows matched by event ID (name fallback only without ID) to the latest three alliance events, counts every recorded row including zero, averages valid nonnegative points and recorded PPQ independently, and uses the lowest positive integer rank. No matching rows means zero recorded events and unavailable averages/rank. Missing events are not zero-point rows; no normalized score, eligibility or benchmark changes. Two-/three-player difference and visibility rules remain unchanged. The table caption and accessible region label follow the selected period. Event comparison consumes eventAnalytics for each selected event; report totals and reconstructed totals separately. Percentage changes in shares and attainment are percentage-point differences; absolute points/count differences and relative reported-points change are distinct. Relative change requires a positive reference total. Placement improvement is reference rank minus selected rank. Compare all seven mutually exclusive attainment bands using the selected common measure but each event's own denominator; missing denominators yield unavailable values. Concentration, band shares, count coverage and discrepancy changes have no automatic favorable direction. No composite event score, common-event player score, causal decomposition or unmatched-player inference is calculated.

For optional three-subject comparisons, use the same period and existing profile calculations for each player independently. The Overall score spread is highest minus lowest among all three Overall scores, in score points; unavailable if any is not rated. Temporary series visibility filters radar geometry, displayed axis values and chart tooltip/accessibility descriptions to visible subjects; it does not change calculations, Overall scores, spread or recorded results. For two or three events, A is the explicit baseline; B and C compare independently against A. Headline relative points = 100 × (subject reported points − A reported points) / A reported points when A > 0. If A is zero, display the absolute difference; missing totals are unavailable. Placement improvement = A rank − subject rank, labeled higher/lower. Metric tooltips give subject minus A in native units (pp for percentages). Player difference direction remains A minus B/C. The three-way distribution uses each event's own denominator for the common Entries/Points measure and all seven mutually exclusive bands, including unavailable. Two subjects remain sufficient. All six descriptive event metrics are visible under their established dimensions; no normalization or formula changes. No analytical model changes.


## Maintenance

Keep definitions, eligibility, denominators, missing-value rules and examples synchronized with the calculation functions. Update affected references in the same PR; distinguish illustrative examples from dated recorded data. Do not invent missing observations. Visual encoding belongs in [DESIGN](DESIGN.md), operating procedures in [README](README.md), and dated implementation decisions or measured validation in [AUDIT](AUDIT.md). Follow [documentation maintenance](README.md#documentation-maintenance).

Expanded event evidence tables present the same native observations for either two or three events. Numeric subject B/C tooltip differences use subject minus Event A, in native units or percentage points for rates; no additional delta column or favorable direction for descriptive concentration, metadata or quality. No data definition, denominator or analytical score changes.

### Reviewed kingdom and ownership periods (approved R07 hybrid policy)

The R07 release activates reviewed participation only for explicitly approved profiles; other profiles retain the legacy denominator. The complete registry contract and publication/scoring approval flags are required. For reviewed profiles, W consists of valid recorded results plus events without a
result during confirmed or likely presence in the kingdom and the assessed
ownership period. Presence observed during an event also qualifies; an
estimated absence, before joining, after leaving, outside ownership, unknown
kingdom status, explicitly excluded result or ineligible result does not.
A valid recorded result takes priority over an inconsistent contextual status;
such contradictions must be resolved during review. A zero denominator is
unavailable, not zero. No character results are merged. All-time and recent
participation use the same event classification; recent still selects the
last three alliance events, and existing minimum-result qualification remains.
Signals use that same rule in both comparison periods. Other five metrics
and classification thresholds are unchanged.

The timeline and the scoring engine use assessParticipation. Activation requires a complete registry, explicitly reviewed event matrices for reviewed profiles, explicit legacy entries for others, and both approval flags. Before changing the approved release, run the private review utility and reconcile contradictory assignments and all-time/recent classification differences. No approval flags or private mapping are
generated by this utility.

## Appending after the approved R07 release

**Operational update (15 December 2026):** the reviewed R07 model is unchanged by the minimized production cutover. Source processing takes place privately; the public website consumes the approved projection. Recurring append-only updates require exact-candidate review before delivery. This is an operating change, not a change to the formulas or eligibility rules below.

The ten-event R07 snapshot remains byte-for-byte reproducible. The append-only projection does not rewrite existing event results, assessment identifiers or approved membership evidence. When later events are imported, reviewed historical assessments are outside their former operating period; for historical profiles still governed by legacy participation, preserve the previously approved denominator through December 2026 and do not add later events as missed. This cutoff is a scoring boundary, not a factual statement of the date of transfer or membership. Current legacy profiles retain the existing participation method; reviewed absences remain uncertain unless qualified. New or ambiguous source contexts are held separately with unqualified role/operation/period and no invented character key. Existing approved historical scores remain unchanged absent an explicitly reviewed correction.
