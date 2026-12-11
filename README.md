# Kingdom 3662 · Last of 300 Spartan

Alliance Mobilization statistics and performance intelligence for Rise of Kingdoms Kingdom 3662.

The website helps governors understand their results and helps kingdom leadership recognize strong performance, identify development opportunities and prioritize support. It is a static website built from the alliance's Excel workbook; no backend or database is required.

## Website overview

| Page | Purpose |
| --- | --- |
| **Dashboard** | Latest-event spotlight, recent performance pulse, period-specific player leaders and Top 10 overall performers. |
| **Events** | Full alliance development, descriptive Reliability and Contribution, contribution distribution, sortable event history. |
| **Event details** | Recorded results, six descriptive metrics, expandable analysis and data-quality diagnostics, searchable player results. |
| **Players** | Searchable governor directory, interactive performance classification distribution and a consistent statistics table for All-time and Last 3 events. |
| **Player details** | Recorded results, current and former names, placement achievements, period-specific scores and six-metric profile, strengths and improvement areas, performance development and individual event history. |
| **Compare** | Side-by-side player and event comparisons, contextual entry points and shareable selections. |
| **Signals** | Aggregate performance development, detailed six-metric signal matrix, exceptional results and an actionable Performance attention centre. |

### Navigation and legacy route compatibility

| Destination | Route |
| --- | --- |
| Dashboard | `#dashboard` |
| Events | `#events` |
| Event detail | `#event/{id}` |
| Players | `#players` |
| Player profile | `#player/{id}` |
| Signals | `#signals` |
| Compare | `#compare` / `#compare?mode=players&a={id}&b={id}` |

The former Events Beta is now the sole Events experience, selected on 10 December 2026. Canonical routes are `#events` and `#event/{id}`. Legacy `#events-beta`, `#events-beta-analysis` and `#event-beta/{id}` bookmarks redirect via history replacement to the canonical route, preserving event IDs and avoiding an extra Back step. The previous renderers and duplicate Dashboard history/overview are retired.

### Dashboard and Events

Events owns the full Alliance development chart: switch between reported alliance points and numerical alliance placement, with the latest result, change versus the immediately preceding recorded event, all-time best and a full chronological trend. Rank 1 appears at the top. The comparison is labelled Points change or Placement change, describes the latest result relative to the preceding recorded event, and names that reference event. Placement improvements are shown as Up N places and declines as Down N places (a smaller numerical rank is better); equal placements are Unchanged. Unavailable observations remain gaps and Events remembers its metric selection during the current page session. The Dashboard instead opens with the latest event name and date, reported points and numerical placement (with change against the preceding event where available), requirement met among valid point entries and completed/started quests from valid quest records. The latest-event spotlight pairs the prominent reported points figure with a compact zero-based lollipop series of average requirement attainment for up to five recorded events (latest highlighted; exact percentages, zero baseline and 100% minimum reference in the accessible description and a visible threshold key). Each observation reuses eventAnalytics.requirementAttainment: 100 × valid recorded points / (valid point entries × positive event minimum), includes valid zero-point entries, excludes invalid point rows, and remains uncapped; unavailable values remain unavailable. The chart uses a continuous baseline, compact month/year labels, value labels immediately above each marker, a reserved label zone and a one-third / two-thirds desktop KPI/chart split; lollipops emphasize individual attainment results, while the Events line chart retains chronological alliance points/placement development. Three supporting metrics remain subordinate. It links to the matching event detail and Events; its scope is independent of the player assessment period. The Dashboard ends with Player performance; historical alliance analysis and event history live on Events.

The Dashboard Performance pulse reuses the Signals aggregate assessment for the latest event versus the previous three. It reports comparable assessed governors, improving, stable and declining counts, with coverage and unavailable counts. The player assessment period does not change this comparison. The three Dashboard section headings expose matching Explore events, Explore signals and Explore players links. The latest-event spotlight also links directly to the event detail. The Players link is at the section heading rather than duplicated at the Top 10 table footer; the eligible-governor count and independent period selector remain below the heading.

The Dashboard player assessment toggle switches between All-time and Last 3 events. The Top 10 overall performers list is ranked by the unrounded **Overall** score, with a minimum of three historical eligible results. All-time candidates must be at least Reliable in both historical and recent assessments; recent candidates must be at least Reliable in the recent assessment. The three leader cards identify the highest Overall, Reliability and Contribution scores from that same eligible pool. Ties are resolved by Overall score, then name and ID, and disclosed on leader cards. The listing contains up to ten governors; column sorting reorders only this fixed Overall-ranked selection. The leader cards continue to use the full eligible pool.

Event pages retain original account-level result rows, show the event-specific minimum requirement and distinguish results that meet it from those below it. The below-requirement filter does not modify the source data. The Events overview includes the all-time best in Alliance development and the complete sortable event history.

### Players and player profiles

Both listing periods use the same eight columns: rank, governor, Overall, Reliability, Contribution, average requirement attainment, events and classification. Default ranking is by unrounded Overall descending, with name and ID resolving ties. Governors without a comparable Overall have no rank and appear last by default. Alternative column sorting and classification/search filtering preserve the global period-specific rank; sorting precedes pagination. Classification sorting follows the tier order, with Not rated last. The directory includes all governors in the selected population, unlike the restricted Dashboard ranking. Search includes former names; detailed recorded statistics remain on player profiles.

Clicking a classification in the Performance distribution filters the listing. The selection and search text persist when switching periods; pagination resets. Each distribution uses its full period population, not just the current search results.

Player profiles prioritize the selectable performance assessment, with classification, three dimension/overall scores, the six-metric radar, and strengths and improvement areas. The original radar-first layout is retained: radar left and findings right on wider screens, radar above findings on narrow screens. The requirement attainment history uses the shared chronological line-chart visual language with a zero-based percentage axis, all eligible observations, and exact values and point requirements in tooltips. Performance development follows, then all-time Recorded results and event history. The development card shows the existing aggregate signal and its Reliability and Contribution changes (percentage points), along with the exact latest and baseline event names. The aggregate equally weights the two dimensions; points and attainment share one weight within Contribution. Unavailable comparisons are not replaced with zeros. The compact-screen event history uses a sticky event column and contained keyboard-accessible scrolling. Player profiles separate all-time Recorded results from the selectable performance assessment. The assessment toggle changes Overall, Reliability, Contribution, classification, radar metrics and related findings together. Performance development and event history remain separate from that toggle. Placement achievement tiers are mutually exclusive: 1st, 2nd–3rd, 4th–5th and 6th–10th.

## Performance assessment

For explicit formulas, worked examples, KPI definitions and the event analytics foundation, see [METHODOLOGY.md](METHODOLOGY.md).

### Periods and data eligibility

- **All-time:** all included historical results; at least three eligible results are required for performance scores. Participation is measured from the first eligible recorded result through the latest recorded alliance event.
- **Last 3 events:** a fixed window of the latest three recorded alliance events, not the last three events played by each governor. Governors with no eligible result in the window are excluded from the recent population. At least two eligible recent results and three historical eligible results are required for a rated profile.
- An eligible requirement-based result has nonnegative points and a positive event minimum requirement. Included zero-point results count as participation; missing records are not fabricated as zero-point results.
- Quest completion and efficiency require at least 15 valid started or completed quests, respectively, in the selected assessment period. Incomplete or inconsistent quest records are excluded where applicable.
- Missing comparable metrics are unavailable, not zero. A complete assessment requires all six metrics.

### Six performance metrics

Each metric is scored from 0 to 100. Reliability measures absolute dependability; Contribution measures performance relative to alliance benchmarks from the same eligible events.

| Dimension | Metric | Calculation |
| --- | --- | --- |
| Reliability | Requirement met | Eligible results meeting their event minimum / all eligible results. |
| Reliability | Event participation | Eligible results / recorded events in the applicable participation window. |
| Reliability | Quest completion | Pooled valid completed quests / pooled valid started quests. |
| Contribution | Points contribution | Player points / sum of matched event alliance mean points per recorded governor. |
| Contribution | Quest efficiency | Player points per completed quest relative to matched alliance efficiency, weighted by player completed quests. |
| Contribution | Requirement attainment | Mean player requirement attainment / mean matched alliance requirement attainment. |

Reliability percentages map directly to scores. For Contribution, 150% of the matched alliance benchmark corresponds to a score of 100; 100% of the benchmark corresponds to approximately 66.7. Scores are capped at 100 after the underlying metric has been aggregated. The three metrics within each dimension are equally weighted, and Overall is the equally weighted mean of Reliability and Contribution (equivalently, the mean of all six scores).

Average requirement attainment is a separate absolute statistic: the mean of each eligible result's points divided by its own event minimum, expressed as a percentage. It is not the normalized Contribution score and can exceed 100%.

### Performance classification

Classifications use both absolute expectations and relative contribution. Evaluate the Reliable baseline first; Strong and Elite must also meet that baseline.

| Classification | Conditions |
| --- | --- |
| Elite Performer | Reliable baseline; Reliability ≥95, Contribution ≥90, minimum met in ≥90% of eligible results. |
| Strong Performer | Reliable baseline; Reliability ≥90, Contribution ≥75, minimum met in ≥80% of eligible results. |
| Reliable Performer | Reliability ≥80, average absolute requirement attainment ≥100%, minimum met in at least two-thirds of eligible results. |
| Inconsistent Performer | Does not meet the Reliable baseline, but does not meet the Underperformer conditions. |
| Underperformer | Below the Reliable baseline and Reliability <60, average absolute attainment <60%, or minimum met in fewer than one-third of eligible results. |
| Not rated | Insufficient eligible history or missing comparable performance metrics. |

Relative Contribution alone never causes a below-expectations classification. The shields distinguish classification levels; they are not event placement badges.

## Performance signals

Signals compare the latest recorded alliance event with the preceding three recorded alliance events. A governor needs eligible results in all three baseline events. The latest result is compared independently of the selected All-time/Last 3 events profile period.

- Continuous metric changes of at least 10 percentage points (pp) are significant; changes of at least 5 pp are minor. Requirement-met and participation status changes use any difference.
- Baseline quest metrics require at least 15 valid quests and latest-event quest metrics require at least five.
- Contribution changes use uncapped normalized values so improvements above the 100-point display cap are not hidden.
- A comparable aggregate Performance signal requires all six metric deltas. Reliability change is their Reliability-group mean; Contribution change averages the mean of points and attainment changes with efficiency change. The aggregate equally weights those two dimensions. Points and attainment therefore do not double-count volume in the aggregate.

The Signals page opens with the explicit latest-event and three-event baseline scope, followed by the Performance attention centre for leadership review. The aggregate overview and detailed matrix follow; The On this page navigation includes a direct Signal matrix action without changing navigation or filter state. The matrix's methodology is available in an expandable explanation, and the attention groups display their suggested leadership action before selection. No calculation, threshold or assessment eligibility changes.

### Overview and signal matrix

The four overview KPIs are **Governors assessed**, **Improving**, **Stable** and **Declining**. They count comparable aggregate signals independently of classification availability. Improving is ≥+5 pp, Declining is ≤−5 pp, and Stable is strictly between those thresholds. The three direction counts sum to Governors assessed. Unavailable aggregates are disclosed separately.

The matrix retains the six individual metric indicators, tooltips, a sortable aggregate Performance signal with the existing classification-aware development label, and an Exceptions column. Search, metric and direction filters, scope selection and pagination support detailed analysis. Exceptions are limited to **Missed latest event** and **Zero-point result**. These distinguish absent results from recorded zero scores; they do not add extra metric-signal counts.

The aggregate label distinguishes Improving/Declining/Stable from Recovering/Deteriorating/Below expectations for governors whose recent classification is below expectations. Unavailable signals remain unavailable.

### Performance attention centre

The attention centre combines the recent classification with the same aggregate Performance signal to produce four mutually exclusive action groups.

| Group | Recent classification | Signal | Suggested action |
| --- | --- | --- | --- |
| Priority attention | Below expectations | ≤−5 pp | Review decline and offer targeted support. |
| Early warning | Meets expectations | ≤−5 pp | Check in before performance falls below expectations. |
| Recovering governors | Below expectations | ≥+5 pp | Encourage progress and monitor sustained recovery. |
| Positive development | Meets expectations | ≥+5 pp | Recognize progress and reinforce good performance. |

Below expectations means Inconsistent Performer or Underperformer; meets expectations means Reliable, Strong or Elite. Stable governors and those without comparable classification or signal are disclosed separately. Selecting a group opens its governor list, including recent classification, Overall score, signal and profile links. These groups are leadership decision support, not automatic penalties or a new scoring system.

## Event analytics foundation

A shared `eventAnalytics(event)` calculation now provides validated Reliability and Contribution metrics, contribution concentration, mutually exclusive requirement-attainment bands and data-quality diagnostics. The detailed definitions and interpretation rules are in [METHODOLOGY.md](METHODOLOGY.md). The consolidated Events overview and detail render these analytics modules. No composite event score is introduced.

## Data and workbook maintenance

The source of truth is `alliance-mobilization.xlsx`. The Python builder converts its event sheets, metadata, aliases and optional scoring exceptions into `data.js`. Performance assessments and signals are calculated in the browser by `app.js`.

### Name matching

The optional **Name changes** worksheet is the authoritative explicit identity map when present. Its header must contain **Current name** in column B; subsequent rows contain the current name in B and former names in C, D, E and following columns. Inline event names in the form `New Name (Old Name)` are also recognized; explicit mappings take precedence. Alias chains merge into one canonical governor profile.

Example: `RamONa → Aresツ → ✗ Ares ✗ → • Iceball •`.

### Scoring exceptions

The optional **Scoring exceptions** worksheet controls which account-level event results are included in individual governor statistics. Use headers **Event / Player / Treatment** in columns B/C/D; column A can contain a row number.

| Event | Player | Treatment |
| --- | --- | --- |
| June 2026 | ✗ Ares ✗ | Include |
| June 2026 | Aresツ | Exclude |
| July 2026 | ✗ Ares ✗ | Include |
| July 2026 | Aresツ | Exclude |

Include explicitly retains a result (the default). Exclude removes only that account result from canonical player history and statistics; original event data and event-page listings are preserved. Names must match the event-sheet display name exactly. Invalid treatments, unmatched or ambiguous rows, duplicate exception assignments and duplicate included canonical results in one event (when the exceptions worksheet exists) cause build errors. Resolve these explicitly rather than guessing.

Both administrative sheets are excluded from the event list. Event participation counts included result rows, including zero scores. Collective event statistics use recorded account/result rows rather than unique governor identities. Both periods use the arithmetic mean of included event-level PPQ values, including recorded zero values (the recent calculation ignores invalid or negative PPQ). This descriptive statistic is distinct from the pooled benchmark-relative Quest efficiency metric.

### Local build

From the repository root, with Python 3 installed:

```sh
python -m pip install -r requirements.txt
python build.py
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000). Update the workbook and rerun the builder whenever source results change. Preserve the existing event-sheet structure, metadata and identity mappings. No additional spreadsheet columns are required for the browser-calculated assessment metrics.

## GitHub Pages deployment

Configure **Settings → Pages → Source: GitHub Actions**. The workflow at `.github/workflows/update-data.yml` runs on pushes to `main` that change the workbook, builder, frontend assets, requirements or workflow itself. It also supports manual execution via **Actions → Build and deploy → Run workflow**.

The workflow installs dependencies, runs `build.py`, commits changed `data.js` back to `main` using the Actions bot, prepares the static Pages artifact, generates the static share pages and preview cards from the current data with `generate_share.py`, and deploys it. Bot-generated data commits do not trigger another workflow; `data.js` is intentionally excluded from the push path filter. The published HTML substitutes the current Git commit SHA (including any generated-data commit) for `__ASSET_VERSION__` to invalidate cached assets. The source HTML retains the placeholder.

README-only changes do not trigger deployment. Normal data maintenance consists of replacing the workbook and merging the update; normal frontend changes should be reviewed through pull requests before merging.

## Design and implementation

See [DESIGN.md](DESIGN.md) for the shared visual language, icon vocabulary, component standards and responsive review guidelines. Desktop navigation uses flat text labels; the tablet/mobile menu uses neutral outline icons with text. Detail pages retain parent-section highlighting. Section headings, search and event disclosures reuse shared icon definitions; analytical calculations and existing routes are unchanged.

Period selectors and the event-results requirement filter use a shared graphite segmented control (`.watchlist-filters` / `.watchlist-filter`): a recessed outer track, neutral solid selected segment, muted inactive text, visible keyboard focus and responsive wrapping. Selected buttons expose `aria-pressed`. Standalone actions, dropdowns, navigation, analytical cards and chart-based filters retain their own component treatments. Event details use the explicit All players / Below requirement selection and preserve the existing filter state on in-app Back navigation.

### Navigation and contextual Back actions

Dashboard, Events, Players, Signals and Compare are the five primary navigation destinations. The header uses a single-line alliance identity, flat desktop icon-and-text navigation with one neutral selected state and visible governor search. Tablet/mobile retain an icon-and-text hamburger menu with 44px targets, Escape dismissal and outside-click dismissal. Primary pages no longer render redundant Back buttons. Player and event details retain a contextual text Back action above the heading, labelled for the actual preceding internal route, or Players / Events for a direct bookmark. In-page history entries carry a session-specific position to distinguish ordinary navigation from browser Back/Forward, including repeat visits to the same route. Search, filters, sorting, pagination and scroll restoration retain their existing mechanisms; browser Back/Forward also captures outgoing view state. Canonical routes consolidate the event views; calculation methods and assessment data remain unchanged.

### Percentage-point explanations

Every analytical comparison displaying pp uses the shared percentage-point definition via its tooltip or an adjacent circled information control. Dashboard pulse, Signals matrix, attention list and player Performance signal provide contextual help; chart marker tooltips and pp change badges explain the unit directly. A change from 60% to 75% is +15 pp (relative increase +25%), not +15%. The player signal components retain their existing values and dimension colors: Reliability slate blue, Contribution gold. Help is available on hover, keyboard focus and touch.

### Chart readability and table continuity

Radar metric labels and values compensate for SVG scaling, targeting at least 11 screen pixels at supported desktop, tablet and mobile widths, with adjusted label spacing and measured icon placement. The accessible chart description includes all six metric values and unavailable states. The existing radar-first composition and assessment data remain unchanged. The Dashboard Top 10 and Events history use named keyboard-accessible scroll regions and sticky governor/event columns on compact screens (up to 900px). Tables that fit the available space do not require horizontal scrolling; the scroll hint appears only when the region actually overflows. Sort headers expose the active direction; Dashboard and profile history restore the saved direction explicitly on return, and sorting Events history retains its horizontal scroll position. 

### Expandable content

The player profile name history uses a native `details`/`summary` disclosure with a history icon, title, former-name count and rotating chevron. The entire row is interactive, with a minimum 44px touch target (48px on mobile), a compact desktop width, full available width on mobile, visible neutral keyboard focus and reduced-motion support. The disclosure has no bottom divider in either state. The expanded list uses a filled neutral Current badge and muted, unboxed Former labels of equal width, with stronger typography for the current name and a subtle vertical guide. Chronological presentation is unchanged. Profiles without recorded name changes retain their explanatory text. Reuse the shared `.disclosure-row`, `.disclosure-copy` and `.disclosure-content` patterns for future expandable content where appropriate.

### Semantic color system

**Neutral by default. Color by meaning.** Typography, spacing and labels establish hierarchy; color communicates analytical meaning or brand identity.

| Semantic role | CSS token | HEX | Descriptive color |
| --- | --- | --- | --- |
| Background | `--bg` | `#0D1014` | Near black |
| Panel | `--panel` | `#1D2026` | Graphite |
| Raised panel | `--panel2` | `#252A31` | Charcoal |
| Recessed analytical surface | `--surface-recessed` | `#171A1F` | Dark graphite |
| Border / selected | `--line / --ui-selected` | `#353B43` | Dark slate |
| Primary text | `--ui-primary` | `#F7F8FB` | Off-white |
| Secondary text | `--ui-secondary` | `#A1A8B7` | Cool gray |
| Interaction | `--ui-interaction` | `#B8C2D0` | Silver gray |
| Overall | `--performance-overall` | `#F7F8FB` | Off-white |
| Reliability | `--performance-reliability` | `#7299D0` | Slate blue |
| Contribution | `--performance-contribution` | `#E8C66D` | Gold |
| Positive outcome | `--outcome-positive` | `#93E7BD` | Mint green |
| Negative outcome | `--outcome-negative` | `#F4A6A6` | Soft red |
| Stable outcome | `--outcome-stable` | `#A1A8B7` | Cool gray |
| Unavailable | `--outcome-unavailable` | `#8993A2` | Muted gray |
| Analytical reference / threshold | `--chart-reference` | `#A1A8B7` (alias of secondary text) | Cool gray |
| Compare subject A | `--compare-subject-a` | `#F7F8FB` | Off-white |
| Compare subject B | `--compare-subject-b` | `#B19CEC` | Violet |
| Compare subject C | `--compare-subject-c` | `#53C8C5` | Turquoise |
| Brand primary | `--brand-primary` | `#E8C66D` | Gold |

Semantic naming is mandatory for tokens, chart tones, component classes and analytical logic; descriptive color names are documentation only. Analytical thresholds use the neutral `--chart-reference`, aliased to `--ui-secondary`. Violet is reserved for Compare subject B; reference lines are dashed and include an explicit key. Compare subject slots A/B/C retain semantic tokens. The preview generator reads literal semantic colors directly from `styles.css`. Standalone SVG/PNG brand assets and HTML/manifest theme metadata intentionally retain self-contained colors; synchronize those assets when brand or theme colors change. Component-specific neutral surface, opacity and shadow treatments do not encode analytical meaning.

Navigation, sorting, pagination, links, focus and selection are neutral and never recolor analytical values. Ordinary ranks and records use labels and hierarchy rather than an achievement palette. Descriptive charts default to white; chart hover halos inherit series colors. Overall and reference tokens distinguish analytical series; Compare has separate subject A/B/C tokens. Green/red communicate outcomes only. Branding and Contribution share a HEX but have independent tokens. New components use semantic tokens and document any changes here. Check contrast, keyboard focus and desktop/mobile rendering before merging.

The graphite interface uses shared overview strips, consistent numeric hierarchy, compact classification shields, responsive charts and accessible hover/focus tooltips. Mobile navigation and contained table scrolling keep the page usable on narrow screens. Recorded event intervals may span multiple months; charts do not interpolate missing events.

| File | Role |
| --- | --- |
| `alliance-mobilization.xlsx` | Source event records, metadata and identity maintenance |
| `build.py` | Workbook parsing, validation, canonicalization and data generation |
| `generate_share.py` | Static share pages and branded Open Graph preview PNGs |
| `data.js` | Generated browser data |
| `app.js` | Routing, shared rendering, scoring, classification, filtering, signals, event analytics and Compare event binding |
| `compare.js` | Compare state, subject selection, native-unit event comparisons and player comparison rendering; loaded before app.js |
| `dashboard.js` | Dashboard rendering, recent attainment, ranking and independent assessment period state; loaded before app.js |
| `METHODOLOGY.md` | Detailed formulas, worked examples, KPI glossary and event analytics definitions |
| `DESIGN.md` | Visual system, layout and interaction standards |
| `tests/website.spec.js`, `tests/validate-data.cjs` | Browser and generated-data regression checks |
| `styles.css` | Shared design tokens, components and responsive layout |
| `index.html` | Static page shell and navigation |
| `requirements.txt` | Python dependency specification |
| `.github/workflows/update-data.yml` | Automated data generation and Pages deployment |

The README and linked methodology document current behavior rather than historical release notes. Each functional pull request must review and update relevant documentation alongside the implementation. The Git commit history and pull requests retain the change history.

### Deeper event analysis

Contribution distribution uses an independent event selector (latest by default). Its Contribution profile card explains typical scores and concentration through four concise KPI descriptions and per-metric information tooltips, including the selected event's top-20% population and 150% threshold where available. It combines median and average points, top 20% share, 150%-or-more share and requirement-attainment bands with an Entries / Points selector. Event details reuse the same four contribution profile metrics, tooltips and attainment bands, fixed to the viewed event. The previous-event comparison and separate Top 10 share display are removed; comparisons are provided in the dedicated Compare workspace. Account entries are not historical membership rosters.

### Events: progressive disclosure

The separate Event analysis workspace remains retired. Its former route redirects to Events. The overview omits benchmark controls, driver decomposition, additional historical distribution charts and the overview quality table. Reported alliance points and placement are available through the Events Alliance development chart, recorded-results strip and event listing. Event-level quality diagnostics remain available.

**Chart convention:** chronological development uses line charts; distributions use bars. Missing historical observations remain gaps.

### Shared event analytical dimensions

The Events overview and Event detail use the same semantic dimensions as player analysis, but event metrics are descriptive and not normalized player scores. Reliability (slate blue, #7299D0) comprises requirement met, active scoring share and quest completion. Contribution (gold, #E8C66D) comprises average points per valid entry, quest efficiency and requirement attainment. Event outcome (white) includes reported alliance points and placement. Median points and concentration remain neutral supplementary statistics; their selected-event statistics are available in Contribution distribution on Events. The overview has two independent dimension charts and a fixed event-by-event results table. Metric identity colors apply to headings, values and historical chart series including their hover markers, not generic controls. Reference values remain purple and outcome deltas retain green/red semantics. Active scoring share is not membership participation. No composite event performance score is introduced. 

### Events: overview and detail

The neutral four-KPI Recorded results strip (all recorded events, without a redundant All-time heading label) is followed by Alliance development and Performance overview with two integrated dimension charts and six clickable period KPIs, defaulting to Latest event; All-time and Last 3 events remain available. Contribution distribution and requirement attainment share an independent event selector. Historical lines use zero baselines for points and shares, gaps for unavailable observations and 0–100% axes for bounded shares; attainment can exceed 100%. The five-column sortable history defaults newest first and links to Event details. Event details retain the four-KPI strip, reward icon, six performance metrics, top-right player filter and full column headings. Collapsed Additional event analysis appears before Player results; Data quality and methodology stays below the table. In-app selections persist in memory. 

### Semantic icons and event table interactions

Reuse the shared outline icon registry for section headings and analytical dimensions: target for Reliability, bars for Contribution, gauge for performance overview, history for recorded event listings, and users for player results. Icons accompany text and inherit the relevant semantic color; neutral headings remain neutral. The Performance signal matrix uses slate blue and gold only for dimension group headings and their icons. Individual metric labels and icons are neutral; transparent signal cells use green/red directional symbols, subdued stable/unavailable marks, neutral row hover and subtle row separators. Exception labels use neutral outlined indicators with outcome-colored directional symbols. Existing signal definitions, tooltips and thresholds are unchanged. Events history uses clickable rows and the common neutral hover/focus treatment, with a keyboard-accessible event link and no redundant arrow beside the name. Event-detail requirement status uses a small green check or red cross next to the points value, with accessible labels and a matching legend, rather than colored row fills or edge stripes. Filters and numeric sorting remain unchanged. The integrated metric selector uses only the shared neutral selected background, without a colored bottom underline.

The Events overview and the Additional event analysis disclosure on Event details share one distribution renderer. The detail has no event selector and retains an independent Entries / Points preference for each viewed event. The distribution component does not compare events. Alliance development provides the latest-versus-preceding comparison; the dedicated Compare workspace supports event-to-event comparison.

### Shared analytical presentation

Recorded-results strips on Dashboard, Players' profiles, Events, Event details and Signals share the recordedKpi renderer. Chart summaries use a shared value/caption renderer. KPI labels, values and notes align consistently; SVG axis labels compensate for viewport scaling and player event labels are reduced on narrow charts. Assessment periods remain independent of full historical chart scope. Responsive analytical-component tests run at all three standard viewports.

### Event player results

Event details use one results renderer. Search matches recorded, current and former governor names; combine it with the requirement filter. Sort the complete row set before showing 25 matching entries per page. Counts distinguish matching results from all recorded entries. Clear filters resets search and requirement selection, not sort order. Search, filter, sort and page are remembered independently per event detail route during the current browser session (in-memory, not across reloads). The governor column remains visible during horizontal scrolling at tablet and mobile widths. The established requirement indicators are retained.

### Players and Signals listings

The Players directory and Signals matrix use the shared governor search and pagination presentation established on event details. Both show matching counts and a visible result range, provide clear filters, and retain 25-row pagination and existing global sorting. Players reset clears the name query and classification filter without changing the assessment period or sort. Signals reset restores All metrics, All directions and Signals only, clearing the name query without changing sort. At widths up to 900px, the governor column is sticky within a horizontally scrollable table. Existing assessment and signal calculations remain unchanged.

### JavaScript validation

Before merging application changes, validate `app.js`, `compare.js` and `dashboard.js` with `node --check` and smoke-test affected routes. Compare and Dashboard are classic scripts with shared dependencies resolved when their functions are called. Dashboard initializes only its own independent ranking/period state; the application owns routing, delegated events and startup. All scripts are versioned and deployed together.


### Visual foundations and responsive layouts

The shared page canvas is solid graphite, with an explicit dark root background instead of a fixed gradient. Standard cards use solid surfaces, neutral borders and no decorative shadow. Event performance groups have recessed neutral surfaces; dimension identity remains in headings, values and charts. Shared type and spacing refinements preserve existing analytical content. The hamburger navigation now also serves tablets up to 900px. Dashboard leaders retain three equal columns above 680px and stack on mobile. At widths up to 480px, event metrics use horizontal rows with their full explanatory notes and values; the overview rows continue to select the corresponding historical chart. See [DESIGN.md](DESIGN.md).

## Automated website validation

The **Validate website** workflow runs on pull requests targeting main and can be launched manually in Actions once it is on the default branch. It checks JavaScript syntax, rebuilds the workbook data without committing it, validates basic event/governor identity integrity, and runs the full Chromium regression suite at desktop (1440×900), tablet (768×1024) and mobile (390×844) sizes, plus focused Firefox desktop and WebKit mobile-emulation compatibility and accessibility checks.

The original 90 Chromium regression combinations (30 per viewport) cover all seven canonical page types, including event and player details, plus legacy event redirects, check page headings, key content, browser errors and horizontal document overflow, and exercise navigation, independent event distribution controls and the requirement filter. Additional responsive assertions verify the dark canvas, hamburger behavior and search width, equal-width leader cards on desktop/tablet, stacked mobile leaders and event metrics, and metric chart selection with visible notes. Full-page screenshot appearance still requires visual inspection. Representative event and governor IDs are selected from the current dataset rather than hardcoded. Full-page and targeted interaction screenshots are written to screenshots/<viewport>/, and HTML reports and failure traces are uploaded as Actions artifacts for seven days, including on failed runs where available. These are review screenshots, not pixel-comparison baselines.

To run locally with Node.js 22 and Python installed:

```sh
python -m pip install -r requirements.txt
python build.py
node --check app.js
node --check compare.js
node --check dashboard.js
node --check data.js
node tests/validate-data.cjs
npm install
npx playwright install chromium firefox webkit
npm test
```

Playwright starts a temporary local HTTP server. The validation workflow uses Node.js 24-compatible setup-node and upload-artifact actions (v6), while the test process runs Node.js 22. Automatic npm caching remains disabled until a verified lockfile is committed. CI pins Ubuntu 24.04 LTS and Playwright 1.56.1 to avoid unsupported operating-system changes from the ubuntu-latest runner alias. Upgrade the runner and browser dependency together after verifying compatibility; a generated npm lockfile should be committed after dependency resolution is verified, then CI switched to npm ci. No test assets are published to Pages. The existing deployment workflow and branch protection are unchanged; review required-check and branch-protection settings separately before changing them, including compatibility with the generated-data bot workflow.

### Analytical clarity and assessment coverage

Requirement attainment is points relative to the minimum and can exceed 100%; Requirement met is the share meeting the minimum. The player attainment line includes a 100% reference and names the previous eligible recorded event for changes. The directory's Attainment (%) is the absolute mean, not the normalized Contribution metric. Dashboard, Players and Signals use a shared neutral ten-segment proportional coverage visualization (exact fractional fill, no rounded scrollbar-like thumb): player rating coverage uses the selected directory population, while signal coverage uses baseline-qualified governors and requires all six comparable changes. Both denominators and unavailable counts are explicit. Events identifies selected KPI scope separately from all-event charts and qualifies quest completion where inconsistent records were excluded. Event-detail metrics disclose affected invalid point populations. No assessment formulas, eligibility or source values change.

### Mobile-first listings

At widths up to 680px, Dashboard Top 10 and Players show Governor, Overall and classification; Signals attention shows Governor, classification, Overall and aggregate change; the signal matrix shows Governor, exceptions and aggregate change; event results show Governor, Points and explicit requirement status; alliance and player event histories show Event, rank and points. Each uses the existing semantic table with a Compact view / Full table switch, independent per route and listing during the page session. Full mode restores all columns and sorting, sticky identity columns and horizontal scrolling when needed. Filtering, sorting, pagination, links and underlying data are shared, not duplicated. Tablets default to full tables with an optional compact presentation up to 900px; desktop retains its full tables. Events overview and detail expose direct access to their listings through On this page, without changing routes.

### Accessible navigation and global search

Global search matches all canonical governor identities, including former names, independently of the directory's filters. Current exact, prefix and substring matches rank before former-name-only matches; up to six direct profile results appear, plus View all matching governors. Arrow keys select, Enter activates the selected result (or opens all matches if none is selected), Escape dismisses, Tab continues normal navigation. Selecting all matches resets the directory to All-time and clears classification filters. Skip to content focuses the page heading without changing routes. New route navigation focuses the heading; returning to a saved route retains scroll and filter state and focuses the main landmark. Invalid or malformed links show a meaningful recovery page. Event requirement outcomes use distinct check/cross marks with accessible text in full tables and explicit status text in compact views. Unavailable marks remain visible; selected analytical tiles preserve signature-color contrast. Tooltip content can be hovered and dismissed with Escape. These changes do not alter any analytical values or eligibility. Full accessibility conformance still requires dedicated manual assistive-technology and cross-browser verification.

### Visual polish

The Dashboard Performance pulse uses one separator between its KPI strip and assessment coverage. Event dates use a concise recorded-date range, with month/year boundaries preserved and original text retained if parsing is unavailable. The player Performance profile inherits the assessment period from its parent heading and retains the radar-first composition without redundant headings; optional improvements are labelled Further opportunities when appropriate. Compact listing choice is available through 900px, defaulting to full above 680px. Pointer-driven heading focus remains present for assistive technology without an intrusive outline; keyboard-driven heading focus retains the visible indicator. All underlying data and analytical calculations remain unchanged.

The Performance attention centre and Events Performance overview use the same selected-state treatment: a neutral recessed surface and light outline for `aria-pressed=true`, a distinct hover state for unselected controls, and a visible keyboard focus indicator. Selection never changes the semantic outcome colors or the Reliability and Contribution signature colors. The attention centre selects one action group; the overview selects one historical metric per dimension independently.

Fresh navigation, including a search result for a previously visited governor, focuses the destination heading and starts at the top. Only actual Back/Forward history traversal restores the saved scroll position and focuses the main landmark. Route filters, sort and pagination state remain available; deferred scroll restoration is guarded against newer navigations. Keyboard-triggered heading focus remains visible.

### Analytical table clarity

The Signals summary card (four KPIs and assessment coverage) and performance signal matrix form a shared vertical stack using the standard 16px spacing token. At widths up to 900px, table view uses a two-choice segmented control with persistent Compact and Full table labels, `aria-pressed` selection, and a concise explanation of visible columns. The full view displays its horizontal-scroll hint only when overflow exists. Selecting the already-active view is idempotent. Switching views preserves the actual table, rows, order, filters, pagination and saved route mode. Active sort headers use font weight and the direction arrow, without a filled background or shadow, and retain accessible sort state. The browser suite verifies card spacing, selection semantics and transparent sorted headers, and captures both compact and full states for visual inspection.

### Final QA and shared signal summary

Dashboard Performance pulse and Signals Performance change overview now share `performanceSignalSummary()`, including the comparison scope, four identical KPIs and threshold labels, outcome colors, and assessment coverage within a single card. One divider separates the KPI strip and coverage; the summary and matrix retain their 16px gap. Page-specific coverage explanations preserve the independent Dashboard assessment period and Signals baseline eligibility context. Comparison links share the neutral interaction color and keyboard heading focus fits the text rather than spanning the full page.

The expanded QA suite adds 320, 680, 900, 901, 1024 and 1920px responsive checks across all seven canonical page types, in addition to the three standard viewport configurations. It checks document/header reflow, one visible page heading, named scroll regions, independent table mode and sort states, reduced-motion behavior, and eight principal opaque text/surface contrast pairs (at least 4.5:1). It also measures shared summary geometry, metric and coverage parity and the matrix gap, and captures both summary cards and selected extended-width pages. These are targeted browser and visual checks, not full WCAG certification, actual browser zoom testing, cross-browser benchmarking or assistive-technology user testing. 

### In-page navigation

All six analytical page types use a shared, sticky **On this page** navigation region immediately below the page heading. Only major destinations are included, in document order; omit the region when fewer than two meaningful sections exist. Render destinations only, with no visible noninteractive On this page label; retain that accessible navigation name. Flat neutral section buttons with a single thin active underline (no competing strip baseline) and aria-current="location" track the current section during scrolling or jumping; they are not filters. The strip stays below the primary header, with one horizontally scrollable row on narrow screens, 44px touch targets, automatic horizontal reveal of the active section without stealing focus, and visible keyboard focus. A section action focuses its actual heading, named region or native disclosure summary and computes clearance for both sticky layers without changing the SPA hash, browser history, filters, sorting, period or pagination. Disclosure destinations remain collapsed until explicitly activated. A transient focus marker is cleared on blur. Regression tests exercise every destination, sticky geometry, scroll-aware selection, unchanged state, disclosure activation and period rerendering. 

### Dashboard focus and listing refinement

Rank numbers in all governor and player-event listings use neutral tabular typography without circular containers; actual sorting, original ranks, achievement badges and alliance placement indicators remain unchanged. The Players performance distribution aligns classification rows, column headings, coverage and footer with its card content edges. Both event distribution views use neutral bars, a subtle divider at 100% attainment and a hatched unavailable band. Outcome colors remain reserved for actual status and change indicators; counts, denominators, modes and thresholds are unchanged.

### App identity and home-screen installation

The Kingdom 3662 identity retains the established stacked gold #E8C66D monogram on graphite #1D2026. The top-bar logo (`icons/logo.svg`, version C) preserves its fine inset gold outline. The browser SVG and 32px PNG favicons omit the outline and use a 20% corner radius with transparent outer corners. The borderless app-icon master (`icons/app-icon.svg`) and 180px Apple touch / 192px / 512px manifest PNGs retain an opaque square graphite canvas so the operating system can apply its own icon mask. All three SVG masters share the original path geometry. The top-bar mark links to Dashboard; the link retains an accessible name. The standalone manifest uses relative project paths and starts at Dashboard. Safari users can add the website via Share → Add to Home Screen; display name is 3662 AM. No offline service worker. Deployment copies and versions the assets and manifest; icon-only updates trigger deployment.

### Audit follow-up

Dashboard leaders have a collective subsection heading. The Players period control is grouped with Player performance; Governor directory stays stable when filtering. Events history jumps to its actual heading. Profile findings are nested under Performance profile, and Performance signal is a peer of Requirement attainment. See [AUDIT.md](AUDIT.md) for scores and validation limits.

### Post-consolidation hierarchy and navigation

The Dashboard latest event is a linked H3 under Latest event; Recent requirement attainment is a labelled figure. Both historical listings use Event history, matching the section shortcuts. Players groups the shared period control, distribution and directory under the labelled Player performance section; its first shortcut reaches the parent heading and period selector. Signals uses Performance change overview for the summary, distinct from the detailed Performance signal matrix; the card references its visible heading. Native event-detail disclosures retain their summary controls with H2 heading markup and subordinate H3 content. No analytical values, calculation methods or assessment thresholds change.

The five primary destinations are native hash links with `aria-current="page"`; modified clicks and browser link actions work normally. Section actions remain buttons with `aria-current="location"`, one active underline and horizontally scrollable labels. Noninteractive edge chevrons appear only when more items exist in that direction, in reserved gutters outside the scroll region. Fresh document loads do not steal focus; programmatic and pointer-driven route changes have no decorative outline, while keyboard activation and skip-to-content retain visible heading focus. Keyboard-focused controls in the main content are brought below the sticky header and section bar if obscured. The regression suite checks semantics, focus, disclosure activation and overflow states at the three standard viewports. Browser accessibility-tree behavior for native summary headings and real Safari/iOS, screen-reader and complete WCAG verification remain outstanding.

## Compare workspace — initial rollout

Open Compare from primary navigation, or use Compare player / Compare event in the corresponding detail header. Contextual links preselect the current subject and inherit the selected player assessment period. Choose two or optionally three distinct subjects using one searchable combobox per slot (player search includes former names). Click to browse all eligible subjects or type to narrow the results, then select directly from the list; keyboard navigation, Enter, Escape, clear selection and outside dismissal are supported. Player A/B/C or Event A/B/C use white, violet #B19CEC and turquoise #53C8C5 respectively. Swap buttons between adjacent populated slots exchange A/B or B/C; the colors stay with their slots. Add another player/event opens a removable third slot; leaving it empty never blocks the original two-subject comparison. The chain-icon Copy comparison link button copies a dedicated crawler-readable `share/compare/players/` or `share/compare/events/` URL with the complete selection, period and distribution measure in the HTTP query string. Opening the link redirects to the original hash-based comparison route; reload and Back/Forward retain the URL selection. Changing a comparison control replaces the current comparison history entry rather than adding an entry per interaction. Invalid or duplicate IDs are treated as unselected.

Player comparison uses one Metric comparison card containing the linked governor names (which double as the radar legend), existing Overall scores, full performance classifications with explanatory tooltips, eligible-event coverage and an inline Overall score difference (two subjects) or neutral highest-minus-lowest Overall spread (three rated subjects). A circled information control beside Metric comparison explains the shared period, six equally weighted metrics, matched benchmark target, eligibility, missing data and series encoding. All six existing normalized scores appear in one labelled overlaid radar, using the player-profile metric names and icons with all exact values directly at each axis. The standalone Performance overview cards and aggregate Reliability/Contribution score tiles are retired from Compare; the dimension-specific metrics remain in the radar. The shared All-time / Last 3 events toggle sits beside the Metric comparison heading and updates the scores, labels, coverage and radar together. All-time recorded results remain independent and separate. The player metric bar view and redundant exact-score table are retired. Legacy chart-view URL parameters are ignored. The same profile functions and eligibility rules are reused; the period is shared, but individual eligible event windows may differ. Missing observations remain unavailable. Event comparison includes reported alliance points and placement, level, reward, minimum requirement, absolute/relative points differences, six descriptive performance metrics, contribution concentration, all seven requirement-attainment bands (Entries / Points), and data-quality reconciliation. No event score is introduced. Difference direction is A minus B (and A minus C when applicable), with placement expressed as improvement/decrease in places; points-relative change is unavailable at a zero reference. Neutral differences are used for concentration, coverage and distribution.

Primary navigation icons accompany text at every supported width, including desktop; tablet and mobile retain the icon-and-text menu. Seven page types now include Compare, with an empty state and two populated modes. The comparison rollout supports two or three subjects; common-event score recalculation, historical trend overlay, matched-governor contribution analysis and benchmark comparisons remain future increments. Those are the next planned increments. CI and fresh screenshot review are pending for the initial rollout.

### Optional third comparison subject

Two subjects remain the default and sufficient for analysis, even when an empty third slot is open. The optional third reference uses the URL parameter `c` (an empty open slot uses `third=1`); duplicates and invalid IDs cannot create an additional subject. Mode changes clear all selections; removing C returns to the original two-subject presentation. Adjacent swap controls exchange A/B or B/C without affecting the remaining slot. Three-player mode adds a turquoise dotted series and outlined diamond markers; individual show/hide controls remove that player's radar shape, markers, axis values and tooltip details, with separators rebuilt for the visible series. Overall scores, spread and recorded results remain available. Eye and crossed-eye icons distinguish shown and hidden states; A uses a filled circle, B an outlined square, and C an outlined diamond. Visibility resets on re-render. Three-player score spread requires all three Overall scores to be valid. Event comparison uses one integrated outcome card with two or three subject summaries and compact A-minus-reference points (absolute and relative) and placement changes. Both modes use grouped distribution columns for all seven bands, retaining Entries / Points selection and unavailable values; detailed data quality is a collapsed disclosure. At narrow widths, three player summaries become compact rows; grouped distributions and tables scroll within their containers. Two-subject player radar and table deltas remain in their established forms. The original three-subject implementation passed its 81-test validation; the single-picker refinement requires fresh CI and visual review.


## Sharing on Discord and other social platforms

**Phase 1: static share pages (GitHub Pages only).** The root HTML has branded Open Graph metadata rather than a misleading Dashboard-only preview. Use **Copy page link** in the Dashboard, Events, Players, Signals, governor profile or event detail header; use **Copy comparison link** in Compare. These actions copy crawler-readable URLs rather than the address bar's hash-only route. If clipboard access is denied, the same URL is shown in a selectable input. Existing hash routes and bookmarks continue to open the existing application; copying a hash-only browser address may still produce the generic site preview.

The generator runs after workbook data generation and publishes eight branded 1200×630 PNG designs (gold monogram, graphite canvas, page-specific title and outline illustration, with no potentially stale performance scores). It writes static HTML for the four main page types, every current governor identity and event, and two comparison modes. Governor/event page metadata contains the actual current name. Identity path segments use lowercase UTF-8 hex of the canonical ID, avoiding filesystem/URL issues for decorated names and special characters. Pages redirect browsers to the same-site SPA hash route; comparison pages forward only the allowlisted selection and period/measure parameters from the query string. The comparison mode is determined by the share path. Invalid selections are handled by existing Compare logic. A normal anchor is available if JavaScript navigation fails; interactive analysis and exact comparison selections require JavaScript. If a canonical identity is removed or changed in the source, its generated share path may also change; this is not a permanent redirect registry.

Example comparison URL:
```
https://kingdom-3662.github.io/alliance-mobilization/share/compare/players/?a=Andzia&b=%E3%83%BBAres%E3%83%BB&c=15Zax&period=recent
```

The static comparison preview is **mode-specific, not subject-specific**: all player comparisons share a player-comparison card, and all event comparisons share an event-comparison card. We intentionally omit a query-less og:url on comparison landing pages to avoid advertising a link which loses the selection. Static preview metadata and actual navigation are separately tested. The browser test server generates share output automatically; to inspect manually, run `python generate_share.py` after installing requirements and generating data.js. Generated `share/` and deployment `site/` are ignored by Git. Pillow uses a system DejaVu font where available, with a built-in fallback. The build outputs are versioned for caching; Discord and other clients may independently cache previews. Actual Discord embedding/click behavior needs confirmation after deployment.

**Phase 2: dynamic comparison previews (deferred).** A small separately hosted HTTPS service (for example a Cloudflare Worker) can generate subject-specific Open Graph titles/descriptions and branded images for arbitrary combinations without generating millions of files. It must validate canonical IDs against current published data, preserve the complete selection, escape user-controlled strings, restrict redirects to this site, provide caching/versioning and safe fallbacks, and avoid implying stale scores are live. Service provisioning/deployment and verification are required before changing the copied comparison link to use it. No external service is configured in Phase 1.

Audit refinement: at widths up to 370px, the three Dashboard supporting KPI labels wrap within their columns rather than collide. Event comparison preserves all metrics, event metadata, shareable selections and missing-value behavior; repeated reference legends are minimized and the data-quality table remains accessible through a native disclosure.

### Shared spacing and typography

The shared design tokens govern the page and section heading scale, analytical card titles, support text and chart axes. Standard table header gutters align to the 20px desktop / 16px mobile card padding. Major analytical sections use 32px / 24px spacing and section headings use 16px / 12px clearance. Intentional featured KPI typography, identity labels, compact chart labels, table density and responsive exceptions remain distinct. DESIGN.md defines the scale; extended viewport tests check actual computed heading sizes and selected standard card/table gutters.

### Compact event comparison and Signals follow-up

Event comparison prioritizes one combined outcome/performance card (linked event identity, reported points, placement, compact A-minus-reference differences and all six descriptive metrics in a single native-unit table). Reference values show their A-minus-reference delta directly; percentages use pp. The same grouped distribution is the second primary module. Recorded minimum, levels, reward, contribution concentration and all data-quality diagnostics are available together in Additional event analysis, closed by default. There is no normalized composite event score. Compare selection, slots, URL, swap behavior and underlying values are unchanged. Signals retains a directly accessible matrix and distinguishes the attention centre's recent population from the aggregate signal baseline-qualified population; assessment eligibility and thresholds are unchanged.

### Cross-browser and automated accessibility baseline

The focused compatibility suite runs on all five configured browser/viewport projects; Firefox and WebKit run only this suite, not the complete Chromium interaction regression. It checks canonical routes, populated comparison states, keyboard navigation, native disclosures and document reflow. Axe-core 4.10.3 scans WCAG 2.0/2.1/2.2 A/AA tagged rules on the seven canonical routes and populated comparison states. Reports record the actual violations, affected nodes, impacts and incomplete checks by route and project; results are attached and uploaded as the `accessibility-baseline` artifact. The first 45 scans in PR #193 recorded zero confirmed violations. Confirmed violations now fail CI, as do unresolved prohibited-ARIA-attribute checks after the four recurring markup patterns were addressed. Other incomplete checks remain reported for manual review; scan errors and failed compatibility assertions fail CI. To run only this suite: `npx playwright test compatibility.spec.js`. WebKit mobile emulation on Linux is not physical iOS Safari. Real-device, screen-reader, manual keyboard/zoom testing and complete WCAG compliance remain outstanding. The runtime performance baseline is measured separately below.

### Runtime performance baseline

Run `npm run test:performance` after installing Chromium and the Python requirements. A separate serial CI step measures Chromium Desktop (1440×900) and Mobile (390×844) with three fresh browser contexts per profile. Each sample records local cold navigation timing, first contentful paint, last observed LCP candidate and layout shift total within the initial observation window, resource transfer/encoded/decoded sizes, Chromium main-thread task and script duration, and in-app route transitions to populated event/player/Compare views using render-readiness plus two animation frames. Reports contain all samples, medians, browser and viewport metadata, raw/gzip/Brotli estimates of the principal source assets, and the original source revision when available. Timings are descriptive, not blocking budgets: validate the measurements and functional readiness, then establish budgets from repeated runs. Reports are uploaded as `performance-baseline`. The unthrottled local Python HTTP server does not represent GitHub Pages compression, network latency, field Core Web Vitals or real mobile hardware. LCP/CLS observations are limited to the defined lab window; no INP is inferred. No production runtime dependency is introduced.

The first runtime baseline (PR #194, run 48733058111) measured 101/95.1 ms median local desktop/mobile load, 52/48 ms FCP, 0.08/0 observed CLS and 60.3–108.9/49.6–97.8 ms warm route readiness. Principal assets totaled 865,992 raw bytes (152,482 gzip / 116,190 Brotli estimates). The measurements favor gradual maintainability-oriented extraction over aggressive runtime optimization. The first extraction separates Compare functions into compare.js; no framework, bundler, changed formulas or deferred loading. The subsequent performance report includes the additional script. Compare rendering and route behavior remain subject to the full regression suite.

All active horizontal proportional indicators (assessment coverage, Dashboard leader scores, classification shares and event attainment-distribution shares on Events and event detail) use the same 4px-high ten-segment renderer with exact fractional fill; retain neutral/metric-specific colors, unavailable hatching and exact textual values. The Dashboard chart uses the existing event-level attainment calculation, not Requirement met or normalized Contribution. The 100% neutral reference is visible, the scale accommodates values over 100%, and the existing 1/3 : 2/3 layout is retained.

### Inset analytical dividers and Dashboard module

Within a single divided analytical surface, vertical separators stop 8px short of the cell's top and bottom, leaving deliberate breathing room at horizontal rules. Keep the existing aligned grid and full-width horizontal rules. This applies to the Dashboard latest-event grid, mobile recorded-result grids, Dashboard/Signals aggregate summaries, player assessment and signal strips, alliance development, and comparison subject summaries. The shared `--analytical-divider-inset` aliases the 8px spacing token. Independent cards, selected metric tiles, chart guides and outer card gutters retain their own separation. The second conservative extraction moves Dashboard-specific rendering, ranking and period state to dashboard.js; shared analytical formulas, route lifecycle and interaction binding remain in app.js. The first Compare extraction passed run 48735155528; median local desktop/mobile load 90/90.2 ms, FCP 60/100 ms, observed CLS 0.08/0, script 33.04/30.45 ms. These three-sample local results do not establish production performance changes. New geometry, navigation and module-integration tests are pending validation.

The Recent requirement attainment chart includes the standard information icon with keyboard, pointer and touch access to its calculation, valid-entry scope and interpretation. The visible neutral 100% reference key remains in place.

The shared analytical bar tokens (`--analytical-bar-height`, `--analytical-bar-gap`, wide/narrow variants and radius) define 4px height (alias of `--space-xs`), 2px default gap, 3px coverage gap, 1px narrow distribution gap and 1px radius. The height follows the 4px structural spacing grid; only gap and radius micro-dimensions are intentional visualization exceptions. Bar widths still follow their containing columns. Signals comparison scope is a neutral unboxed informational row, wrapping or stacking on small screens, with the same exact latest and baseline event names; no new card or score.

Latest event aligns the Alliance points label and Recent requirement attainment title at the same top position on desktop/tablet, with matching 14px neutral supporting-label typography and a shared 28px label row accommodating the information button. The featured points value retains its visual emphasis; mobile stacking and the chart geometry are retained. The audit is maintained newest-first: current evidence and open verification gaps, implementation log by PR (including validation links and decisions), then historical scored assessments. Do not silently increase a score after a change passes CI.
