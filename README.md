# Kingdom 3662 · Last of 300 Spartan

Alliance Mobilization statistics and performance intelligence for Rise of Kingdoms Kingdom 3662.

The website helps players understand results and leadership recognize strong performance, identify development opportunities and prioritize support. It is a static website built from the alliance's Excel workbook; no backend or database is required.

[Open the website](https://kingdom-3662.github.io/alliance-mobilization/)

**Documentation:** [Design system](DESIGN.md) · [Calculation methodology](METHODOLOGY.md) · [Development and release procedures](CONTRIBUTING.md) · [Current audit](AUDIT.md) · [Roadmap](ROADMAP.md) · [Privacy review](PRIVACY-REVIEW.md) · [Quality and source-separation plan](QUALITY-AND-PRIVACY-PLAN.md)

**Current authority:** the deployed #384 baseline uses the adaptive gold shield, F8 footer, Adaptive T header, focal A gold / B steel blue / C purple comparison palette, five languages and approved R07 hybrid scoring. Current definitions in DESIGN and METHODOLOGY take precedence over dated rollout notes. Both legal pages are published; unresolved substantive privacy requirements remain in PRIVACY-REVIEW. Historical audit and roadmap records are linked from their compact current files.

## Localization development

Maintain translation catalogs in `locales/en.json`, `de.json`, `es.json`, `fr.json` and `pl.json`. The English source label is the reference key during this incremental migration; prefer shared terminology, use `uiText()` only at presentation boundaries, and do not translate identity identifiers, analytical keys or source names. Regenerate with `node scripts/build-locales.cjs`; CI checks catalog key parity, nonempty translations, interpolation placeholder parity and the committed bundle. The cross-route locale regression checks authored text, accessible labels, placeholders and titles against the selected catalog. The localization pass also covers the dynamic Dashboard comparison caption, event-month chart labels, selected search counts, additional visible controls, explanatory copy and accessibility labels on all analytical routes. Dynamic templates use explicit data-ui-text / data-ui-label markers or uiText()/uiMessage(); only those authored elements are localized after DOM updates. Raw character names and IDs are never translated. The partial-translation notice remains until every dynamic sentence, tooltip and accessibility label has been reviewed. No runtime translation service. Use `uiEventName`, `uiNumber`, `uiPercent` only for display and retain raw values for sorting and calculations. The optional `am-language` and `am-appearance-remembered` local-storage preferences are written only on explicit remembrance and removed when withdrawn. The deployed browser audit passed on 13 December 2026 for fresh browsing, temporary preferences, remembrance and withdrawal; see [Privacy review](PRIVACY-REVIEW.md). The published legal notice and privacy policy use the same locale preference. See PRIVACY-REVIEW.md for the documented outstanding substantive verification.

## Contents

- [Website overview](#website-overview)
- [Performance assessment and signals](#performance-assessment-and-signals)
- [Compare workspace](#compare-workspace)
- [Navigation and listings](#navigation-and-listings)
- [Sharing on Discord and other social platforms](#sharing-on-discord-and-other-social-platforms)
- [Data and workbook maintenance](#data-and-workbook-maintenance)
- [Architecture and deployment](#architecture-and-deployment)
- [Automated website validation](#automated-website-validation)
- [Documentation maintenance](#documentation-maintenance)

## Website overview

The website uses the approved adaptive gold shield with transparent lambda cut-out, no surrounding tile, and fixed gold-on-graphite favicon, app and share assets. See DESIGN.md for the canonical asset and theme tokens. Appearance follows the device color preference by default. The icon-led Appearance control in the header offers Automatic, Light and Dark; choices remain temporary unless the visitor explicitly selects remembrance, Automatic follows live device appearance changes, and the theme is applied before the stylesheet loads. No account or network request is required. Both appearances share the same layout, data, analytical semantics and paired semantic surface/control tokens. Dark uses the current graphite canvas and card tokens, light uses neutral white cards on a cool neutral canvas; both use corresponding color families and distinct text/graphic accent roles. Dark regression and separate light route/accessibility scans run in all configured browser projects, with nine light route screenshots per project plus explicit two-subject player/event and expanded two-/three-event comparison captures when data permits. Light appearance uses neutral white reading surfaces (#FFFFFF), primary typography #49525C and secondary #5D6772, cool canvas #F1F3F5, recessed controls and raised selected states. The adaptive gold header shield is independent of neutral typography; stable outcome labels and navigation use the secondary foreground. Overall uses neutral typography; comparison subject colors are defined by the current slot tokens and the Compare section of DESIGN.md. Light analytical graphic colors use brighter blue, gold, violet, cyan, green and red for chart marks, including leader progress bars. Stable white KPI surfaces use softer hue-matched semantic foregrounds; tinted and interactive surfaces retain contrast-safe same-hue foregrounds (see DESIGN). Shared summary KPIs, Dashboard, Signals and player/event profiles use primary, dimension or outcome text foregrounds; unavailable player scores and supporting distribution percentages use secondary text. Compare names and headline values share the contrast-safe subject foreground, with normal-size labels retaining 4.5:1 contrast targets. Token-pair contrast assertions in both appearances supplement both-theme axe checks. Automated light and dark route, interaction and reflow coverage is in place; manual rendered and assistive-technology review remains follow-up work.

| Page | Purpose |
| --- | --- |
| **Dashboard** | Latest-event spotlight, recent performance pulse, period-specific player leaders and Top 10 overall performers. |
| **Events** | Full alliance development, descriptive Reliability and Contribution, contribution distribution, sortable event history. |
| **Event details** | Recorded results, six descriptive metrics, expandable analysis and data-quality diagnostics, searchable player results. |
| **Players** | Searchable player directory, interactive performance classification distribution and a consistent statistics table for All-time and Last 3 events. |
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

Events has one canonical overview and detail implementation. Canonical routes are `#events` and `#event/{id}`. Legacy `#events-beta`, `#events-beta-analysis` and `#event-beta/{id}` bookmarks redirect via history replacement to the canonical route, preserving event IDs and avoiding an extra Back step.

### Dashboard and Events

Events owns the full Alliance development chart: switch between reported alliance points and numerical alliance placement, with the latest result, change versus the immediately preceding recorded event, all-time best and a full chronological trend. Rank 1 appears at the top. The comparison is labelled Points change or Placement change, describes the latest result relative to the preceding recorded event, and names that reference event. Placement improvements are shown as Up N places and declines as Down N places (a smaller numerical rank is better); equal placements are Unchanged. Unavailable observations remain gaps and Events remembers its metric selection during the current page session. The Dashboard instead opens with the latest event name and date, reported points and numerical placement (with change against the preceding event where available), requirement met among valid point entries and completed/started quests from valid quest records. The latest-event spotlight pairs the prominent reported points figure with a compact zero-based lollipop series of average requirement attainment for up to five recorded events (latest highlighted; exact percentages, zero baseline and 100% minimum reference in the accessible description and a visible threshold key). The chart uses the existing uncapped event-level requirement attainment defined in [METHODOLOGY](METHODOLOGY.md#contribution). The chart includes a methodology information button and follows the shared [Dashboard spotlight design](DESIGN.md#dashboard). Three supporting metrics remain subordinate. It links to the matching event detail and Events; its scope is independent of the player assessment period. The Dashboard ends with Player performance; historical alliance analysis and event history live on Events.

The Dashboard Performance pulse reuses the Signals aggregate assessment for the latest event versus the previous three. It reports comparable assessed players, improving, stable and declining counts, with coverage and unavailable counts. The player assessment period does not change this comparison. All three Dashboard section headings use quiet destination links (Events, Signals, Players) with outline chevrons. The latest-event spotlight also links directly to the event detail. Player performance has a separate labelled Assessment period row governing both Performance leaders and the Top 10 listing; the redundant eligible-player count and footer navigation are omitted.

The Dashboard player assessment toggle switches between All-time and Last 3 events. Only the player performance section is refreshed; the hero, in-page navigation, latest-event spotlight and performance pulse remain mounted. The selected assessment period resets the leaderboard sort to Overall descending, retains the selected table presentation and restores focus to the selected period control. The Top 10 overall performers list is ranked by the unrounded **Overall** score, with a minimum of three historical eligible results. All-time candidates must be at least Reliable in both historical and recent assessments; recent candidates must be at least Reliable in the recent assessment. The three leader cards identify the highest Overall, Reliability and Contribution scores from that same eligible pool. Ties are resolved by Overall score, then name and ID, and disclosed on leader cards. The listing contains up to ten players; column sorting reorders only this fixed Overall-ranked selection. The leader cards continue to use the full eligible pool.

The Events overview contains Recorded results, Alliance development, Performance overview, Contribution distribution and Event history. The Performance overview offers Latest event, All-time and Last 3 events; select one descriptive metric in each of Reliability and Contribution to change that dimension's historical series without changing the assessment period. The independent distribution event selector defaults to the latest event. Contribution profile gives median/average points, top-20% share and the share at or above 150% attainment; switch distribution between Entries and Points. Event details retain original account-level result rows, event-specific minimum and requirement status, a fixed-event Additional event analysis disclosure and a separate data-quality/methodology disclosure. Event result sorting, former-name search and requirement filtering operate on the complete event data before pagination; only the selected page of up to 25 rows is created in the DOM. Stable sort ties retain the preceding complete row order; on route entry the saved sort is restored from rank order, as before. Page and filter state remain independent for each event. The below-requirement filter does not modify source data. The overview includes the complete sortable event history.

### Players and player profiles

Both listing periods use the same eight columns: rank, player, Overall, Reliability, Contribution, average requirement attainment, events and classification. Default ranking is by unrounded Overall descending, with name and ID resolving ties. Players without a comparable Overall have no rank and appear last by default. Alternative column sorting and classification/search filtering preserve the global period-specific rank; sorting precedes pagination. Classification sorting follows the tier order, with Not rated last. The directory includes all players in the selected population, unlike the restricted Dashboard ranking. Search includes former names; detailed recorded statistics remain on player profiles.

Clicking a classification in the Performance distribution filters the listing. The selection and search text persist when switching periods; pagination resets. Each distribution uses its full period population, not just the current search results.

Player profiles prioritize the selectable performance assessment, with classification, three dimension/overall scores, the six-metric radar, and strengths and improvement areas. The original radar-first layout is retained: radar left and findings right on wider screens, radar above findings on narrow screens. The requirement attainment history uses the shared chronological line-chart visual language with a zero-based percentage axis, all eligible observations, and exact values and point requirements in tooltips. Performance development follows, then all-time Recorded results and event history. The development card shows the existing aggregate signal and its Reliability and Contribution changes (percentage points), along with the exact latest and baseline event names. The aggregate equally weights the two dimensions; points and attainment share one weight within Contribution. Unavailable comparisons are not replaced with zeros. The compact-screen event history uses a sticky event column and contained keyboard-accessible scrolling. Player profiles separate all-time Recorded results from the selectable performance assessment. The assessment toggle changes Overall, Reliability, Contribution, classification, radar metrics and related findings together. Performance development and event history remain separate from that toggle. Placement achievement tiers are mutually exclusive: 1st, 2nd–3rd, 4th–5th and 6th–10th.

## Performance assessment and signals

Player assessment uses six scores on a 0–100 scale: Requirement met, Event participation and Quest completion (Reliability); Points contribution, Quest efficiency and Requirement attainment (Contribution). Overall weights the dimensions equally. All-time requires at least three eligible results; Last 3 events uses the fixed three most recent recorded alliance events, not each player's last three appearances. Recent ratings additionally require two eligible results in that fixed window. Participation uses the appropriate event window; profile, directory, comparison and signal explanations distinguish the fixed alliance windows from individual eligible results. Unavailable scores remain unavailable. Classification uses five tiers and Not rated, with absolute expectations and relative contribution. Classification is not a banding of Overall: absolute expectations are checked first. Average requirement attainment is uncapped and distinct from the normalized Overall and relative requirement-attainment scores. Not rated indicates insufficient comparable evidence, not poor performance. The directory, player profile and Compare classification help explain these distinctions.

For authoritative eligibility, formulas, weights, caps, classification thresholds, ranking rules, coverage denominators and worked examples, see [Calculation methodology](METHODOLOGY.md). Descriptive event analytics use original account-level rows, not inferred historical membership or a normalized composite event score. Events explains that multi-event summaries are equal-weighted averages of available event metrics, not pooled totals. Event detail distinguishes requirement-met share from uncapped average attainment, and active scoring share from membership participation. Event comparison tooltips disclose the six metric populations and native units; each bar scale belongs to its own metric.

### Performance signals

Signals compare the latest recorded alliance event with the preceding three recorded alliance events. A player needs eligible results in all three baseline events. The latest result is compared independently of the selected All-time/Last 3 events profile period.

- Continuous metric changes of at least 10 percentage points (pp) are significant; changes of at least 5 pp are minor. Requirement-met and participation status changes use any difference.
- Baseline quest metrics require at least 15 valid quests and latest-event quest metrics require at least five.
- Contribution changes use uncapped normalized values so improvements above the 100-point display cap are not hidden.
- A comparable aggregate Performance signal requires all six metric deltas. Reliability change is their Reliability-group mean; Contribution change averages the mean of points and attainment changes with efficiency change. The aggregate equally weights those two dimensions. Points and attainment therefore do not double-count volume in the aggregate.

The Signals page opens with the explicit latest-event and three-event baseline scope, followed by the Performance attention centre for leadership review. The aggregate overview and detailed matrix follow; The in-page navigation includes a direct Signal matrix action without changing navigation or filter state. The matrix's methodology is available in an expandable explanation, and the attention groups display their suggested leadership action before selection. No calculation, threshold or assessment eligibility changes.

#### Overview and signal matrix

The four overview KPIs are **Players assessed**, **Improving**, **Stable** and **Declining**. They count comparable aggregate signals independently of classification availability. Improving is ≥+5 pp, Declining is ≤−5 pp, and Stable is strictly between those thresholds. The three direction counts sum to Players assessed. Unavailable aggregates are disclosed separately.

The matrix retains the six individual metric indicators, tooltips, a sortable aggregate Performance signal with the existing classification-aware development label, and an Exceptions column. Search, metric and direction filters, scope selection and pagination support detailed analysis. Exceptions are limited to **Missed latest event** and **Zero-point result**. These distinguish absent results from recorded zero scores; they do not add extra metric-signal counts.

The Performance signal is not a difference between two displayed Overall scores: Contribution changes use uncapped normalized values, points and attainment share one weight, and the dimensions weigh equally. Player profiles and the matrix methodology explain the distinction. Contribution metric tooltips show the displayed (capped) score change separately from the uncapped signal change. The aggregate label distinguishes Improving/Declining/Stable from Recovering/Deteriorating/Below expectations for players whose recent classification is below expectations. Unavailable signals remain unavailable.

#### Performance attention centre

The attention centre combines the recent classification with the same aggregate Performance signal to produce four mutually exclusive action groups.

| Group | Recent classification | Signal | Suggested action |
| --- | --- | --- | --- |
| Priority attention | Below expectations | ≤−5 pp | Review decline and offer targeted support. |
| Early warning | Meets expectations | ≤−5 pp | Check in to understand the decline and help maintain performance. |
| Recovering players | Below expectations | ≥+5 pp | Encourage progress and monitor sustained recovery. |
| Positive development | Meets expectations | ≥+5 pp | Recognize progress and reinforce good performance. |

Below expectations means Inconsistent Performer or Underperformer; meets expectations means Reliable, Strong or Elite. Stable players (both assessments comparable and signal strictly between −5 and +5 pp) and those without comparable classification or signal are disclosed separately. Neither exclusion is an all-clear. The recent population consists of players with at least one eligible result in the latest three recorded alliance events, not verified kingdom membership. Leadership should review player profiles and relevant context before acting. Selecting a group opens its player list, including recent classification, Overall score, signal and profile links. These groups are leadership decision support, not automatic penalties or a new scoring system.

## Compare workspace

Open Compare from primary navigation, or use Compare player / Compare event in the corresponding detail header. Contextual links preselect the current subject and inherit the selected player assessment period. Choose two or optionally three distinct subjects using one searchable combobox per slot (player search includes former names). Click to browse all eligible subjects or type to narrow the results, then select directly from the list; keyboard navigation, Enter, Escape, clear selection and outside dismissal are supported. Player A/B/C or Event A/B/C use distinct comparison-slot encodings defined in [DESIGN](DESIGN.md#compare). Swap buttons between adjacent populated slots exchange A/B or B/C; the colors stay with their slots. Add another player/event opens a removable third slot; leaving it empty never blocks the original two-subject comparison. The chain-icon Copy comparison link button copies a dedicated crawler-readable `share/compare/players/` or `share/compare/events/` URL with the complete selection, period and distribution measure in the HTTP query string. Opening the link redirects to the original hash-based comparison route; reload and Back/Forward retain the URL selection. Changing a comparison control replaces the current comparison history entry rather than adding an entry per interaction. Invalid or duplicate IDs are treated as unselected.

The Compare page heading and browser title follow the selected mode (Compare players / Compare events); the primary navigation remains Compare. Player comparison uses one Metric comparison card containing the linked player names (which double as the radar legend), existing Overall scores, full performance classifications with explanatory tooltips, eligible-event coverage and an inline Overall score difference (two subjects) or neutral highest-minus-lowest Overall spread (three rated subjects). A circled information control beside Metric comparison explains the shared period, six equally weighted metrics, matched benchmark target, eligibility, missing data and series encoding. All six existing normalized scores appear in one labelled overlaid radar, using the shared player-profile axis label renderer: centered icon, first word, second word, then exact percentage values stacked vertically, one marker-coded row per visible player in both two- and three-player comparisons. The dimension-specific metrics appear in the radar without separate aggregate dimension tiles. The shared All-time / Last 3 events toggle sits beside the Metric comparison heading and updates the scores, labels, coverage, radar and recorded results together. Recorded results follow the shared selected period, including the native-unit averages, recorded-event count and best rank. Legacy chart-view URL parameters are ignored. The same profile functions and eligibility rules are reused; the period is shared, but individual eligible event windows may differ. Missing observations remain unavailable. Event comparison leads with aligned subject summaries showing reported alliance points and placement. Event A is the reference; B and C show their own relative point differences and placement changes directly below their values. Exact absolute changes are in tooltips. All six established native-unit Reliability and Contribution metrics are visible as compact 4px segmented bars with exact values and shared per-metric scales. Additional event analysis retains distribution, metadata, concentration and reconciliation. No event score is introduced. Neutral differences are used for concentration, coverage and distribution.

Compare has an empty state and two populated modes. Common-event score recalculation, historical overlays, matched-player contribution analysis and benchmark comparisons are not implemented.

### Optional third comparison subject

Two subjects remain the default and sufficient for analysis, even when an empty third slot is open. The optional third reference uses the URL parameter `c` (an empty open slot uses `third=1`); duplicates and invalid IDs cannot create an additional subject. Mode changes clear all selections; removing C returns to the original two-subject presentation. Adjacent swap controls exchange A/B or B/C without affecting the remaining slot. Three-player mode uses the comparison-slot encodings defined in DESIGN; individual show/hide controls remove that player's radar shape, markers, axis values and tooltip details, with the remaining value rows rebuilt for the visible series. Overall scores, spread and recorded results remain available. Eye and crossed-eye icons distinguish shown and hidden states. Visibility resets on re-render. Three-player score spread requires all three Overall scores to be valid. Event comparison uses one integrated outcome card, a reference caption and two dimension groups containing all six native metrics. B/C minus A point changes use A as the relative denominator; if A is zero, show the absolute change instead. Metric tooltips provide native-unit differences against A. Percentage rates use 0–100%; attainment uses at least 0–150%, expanding in 50-point increments; average points and quest efficiency use a rounded common scale covering selected values. Additional event analysis contains the seven-band distribution, recorded metadata, supplementary concentration metrics and data quality; it stays open during comparison-control updates. No duplicate metric table. Two-subject player radar uses the same stacked value rows; table deltas remain in their established forms.

## Navigation and listings

The full player directory at tablet and mobile widths preserves equal metric columns, complete headings and sort icons in an independently scrollable table. Full event player results likewise retain equal quest-related columns and wrap complete headers without overlap. Compact modes remain unchanged. Name history uses a compact content-width disclosure, while analytical disclosures retain full-width chevrons. Keyboard traversal reveals focused controls within the usable viewport.

Shared filter rows and metric/attention selectors distinguish hover, selection and keyboard focus with neutral surfaces and borders. Segmented controls retain their selected elevation; disabled listing controls remain readable without hover feedback. See DESIGN for the interaction-state contract.

### Primary navigation and contextual Back

Dashboard, Events, Players, Signals and Compare are the five primary navigation destinations. The header uses a single-line alliance identity, flat desktop icon-and-text navigation with one neutral selected state and visible player search. Tablet/mobile retain an icon-and-text hamburger menu with 44px targets, Escape dismissal and outside-click dismissal. Primary pages no longer render redundant Back buttons. Player and event details retain a contextual text Back action above the heading, labelled for the actual preceding internal route, or Players / Events for a direct bookmark. In-page history entries carry a session-specific position to distinguish ordinary navigation from browser Back/Forward, including repeat visits to the same route. Search, filters, sorting, pagination and scroll restoration retain their existing mechanisms; browser Back/Forward also captures outgoing view state.

### In-page navigation

Pages with at least two major analytical destinations use a shared, sticky navigation region immediately below the page heading. Destinations follow document order; omit the region when fewer than two meaningful sections exist. Render destinations only, with no visible noninteractive On this page label; retain that accessible navigation name. At the start of the scroll range, the first destination aligns with the page heading and content grid. Overflow cues occupy the existing page gutters rather than reserving space inside the navigation row. Flat neutral section buttons with a single thin active underline (no competing strip baseline) and aria-current="location" track the current section during scrolling or jumping; they are not filters. The strip stays below the primary header, with one horizontally scrollable row on narrow screens, 44px touch targets, automatic horizontal reveal of the active section without stealing focus, and visible keyboard focus. A section action focuses its actual heading, named region or native disclosure summary and computes clearance for both sticky layers without changing the SPA hash, browser history, filters, sorting, period or pagination. Disclosure destinations remain collapsed until explicitly activated. A transient focus marker is cleared on blur.

### Search and accessible interaction

Global search matches all canonical player identities, including former names, independently of the directory's filters. Current exact, prefix and substring matches rank before former-name-only matches; up to six direct profile results appear in context groups, plus View all matching profiles. Arrow keys select, Enter activates the selected result (or opens all matches if none is selected), Escape dismisses, Tab continues normal navigation. Selecting all matches opens the independent Search results workspace with shareable query and assessment scope. Skip to content focuses the page heading without changing routes. Fresh route navigation focuses the heading and starts at the top. Actual Back/Forward traversal restores the saved scroll and filter state and focuses the main landmark. Invalid or malformed links show a meaningful recovery page. Event requirement outcomes use distinct check/cross marks with accessible text in full tables and explicit status text in compact views. Unavailable marks remain visible; selected analytical tiles preserve signature-color contrast. Tooltip content can be hovered and dismissed with Escape. Overflowing methodology help shows scrolling guidance and supports Page Up/Down and Home/End while its help button is focused; opening a new or previously dismissed tip starts at the top. See [DESIGN](DESIGN.md) for interaction standards and [AUDIT](AUDIT.md) for verified accessibility evidence and remaining gaps.

### Listings and responsive views

At widths up to 680px, Dashboard Top 10 and Players show Player, Overall and classification; Signals attention shows Player, classification, Overall and aggregate change; the signal matrix shows Player, exceptions and aggregate change; event results show Player, Points and explicit requirement status; alliance and player event histories show Event, rank and points. Each uses the existing semantic table with a Compact view / Full table switch, independent per route and listing during the page session. Full mode restores all columns and sorting, sticky identity columns and horizontal scrolling when needed. Filtering, sorting, pagination, links and underlying data are shared, not duplicated. Tablets default to full tables with an optional compact presentation up to 900px; desktop retains its full tables. Events overview and detail expose direct access to their listings through On this page, without changing routes.

Event results, Players and Signals use common search/reset controls, result counts, ranges and 25-row pagination. Sorting applies to the complete matching population before pagination; filters retain original ranks. Event results match recorded, current and former names; the requirement control offers All players / Below requirement. Players reset clears name and classification filters without changing period or sort. Signals reset restores All metrics, All directions and Signals only without changing sort. Back/Forward preserves saved route state. Full tables use named keyboard-accessible scroll regions and sticky identity columns when appropriate; overflow hints appear only when content actually overflows.

## Sharing on Discord and other social platforms

**Static share pages (GitHub Pages only).** The root HTML has branded Open Graph metadata rather than a misleading Dashboard-only preview. Use **Copy page link** in the Dashboard, Events, Players, Signals, player profile or event detail header; use **Copy comparison link** in Compare. These actions copy crawler-readable URLs rather than the address bar's hash-only route. If clipboard access is denied, the same URL is shown in a selectable input. Existing hash routes and bookmarks continue to open the existing application; copying a hash-only browser address may still produce the generic site preview.

The generator runs after workbook data generation and publishes fourteen branded 1200×630 PNG designs (current gold shield on graphite foundation, semantic dark surfaces, neutral page motifs, six role-aware player variants, and comparison subject marks; no potentially stale scores). It writes static HTML for the four main page types, every current player identity and event, and two comparison modes. Player/event page metadata contains the actual current name. Identity path segments use lowercase UTF-8 hex of the canonical ID, avoiding filesystem/URL issues for decorated names and special characters. Pages redirect browsers to the same-site SPA hash route; comparison pages forward only the allowlisted selection and period/measure parameters from the query string. The comparison mode is determined by the share path. Invalid selections are handled by existing Compare logic. A normal anchor is available if JavaScript navigation fails; interactive analysis and exact comparison selections require JavaScript. If a canonical identity is removed or changed in the source, its generated share path may also change; this is not a permanent redirect registry.

Example comparison URL:
```
https://kingdom-3662.github.io/alliance-mobilization/share/compare/players/?a=Andzia&b=%E3%83%BBAres%E3%83%BB&c=15Zax&period=recent
```

Comparison preview graphics and Open Graph titles use the same mode-specific titles as the destination page (Compare players / Compare events), with the shared Performance intelligence eyebrow. The static comparison preview is **mode-specific, not subject-specific**: all player comparisons share a player-comparison card, and all event comparisons share an event-comparison card. We intentionally omit a query-less og:url on comparison landing pages to avoid advertising a link which loses the selection. Static preview metadata and actual navigation are separately tested. The browser test server generates share output automatically; to inspect manually, run `python generate_share.py` after installing requirements and generating data.js. Generated `share/` and deployment `site/` are ignored by Git. Pillow uses a system DejaVu font where available, with a built-in fallback. The build outputs are versioned for caching; Discord and other clients may independently cache previews. Actual Discord embedding/click behavior needs confirmation after deployment.

**Not implemented: dynamic comparison previews.** A small separately hosted HTTPS service (for example a Cloudflare Worker) can generate subject-specific Open Graph titles/descriptions and branded images for arbitrary combinations without generating millions of files. It must validate canonical IDs against current published data, preserve the complete selection, escape user-controlled strings, restrict redirects to this site, provide caching/versioning and safe fallbacks, and avoid implying stale scores are live. Service provisioning/deployment and verification are required before changing the copied comparison link to use it. No external preview service is configured.

Audit refinement: at widths up to 370px, the three Dashboard supporting KPI labels wrap within their columns rather than collide. Event comparison preserves all metrics, event metadata, shareable selections and missing-value behavior; repeated reference legends are minimized and the data-quality table remains accessible through a native disclosure.

## Data and workbook maintenance

The source of truth is `alliance-mobilization.xlsx`. The Python builder converts its event sheets, metadata, aliases and optional scoring exceptions into `data.js`. Performance assessments and signals are calculated in the browser using `analytics.js`; app.js owns application state and rendering.

### Name matching

The legacy **Name changes** worksheet is no longer required. The 20 approved historical chains are archived in `legacy-name-chains.json`; the old worksheet may be removed, or retained unchanged as a compatibility copy. Do not add new aliases or parenthesized former names to new event sheets. Record identity changes in the central identity review instead. The approved historical event prefix is verified against `approved-event-baseline.js` and its release fingerprint; historical edits still require explicit review. Append-only events use exact observed names. Existing ordinary legacy profiles retain their exact-name continuity policy; reviewed ownership periods, former-name collisions and shared physical-character labels do not receive new results by name alone. Conflicting new results remain separately addressable, with unreviewed prior participation, until explicitly qualified. CI logs the unresolved labels. Existing public family cards and profile redirects are preserved. A future approved historical release must update the baseline and legacy archive together as needed.

Example: `RamONa → Aresツ → ✗ Ares ✗ → • Iceball •`.

### Scoring exceptions

The optional **Scoring exceptions** worksheet controls which account-level event results are included in individual player statistics. Use headers **Event / Player / Treatment** in columns B/C/D; column A can contain a row number.

| Event | Player | Treatment |
| --- | --- | --- |
| June 2026 | ✗ Ares ✗ | Include |
| June 2026 | Aresツ | Exclude |
| July 2026 | ✗ Ares ✗ | Include |
| July 2026 | Aresツ | Exclude |

Include explicitly retains a result (the default). Exclude removes only that account result from canonical player history and statistics; original event data and event-page listings are preserved. Names must match the event-sheet display name exactly. Invalid treatments, unmatched or ambiguous rows, duplicate exception assignments and duplicate included canonical results in one event (when the exceptions worksheet exists) cause build errors. Resolve these explicitly rather than guessing.

Both administrative sheets are excluded from the event list. Event participation counts included result rows, including zero scores. Collective event statistics use recorded account/result rows rather than unique player identities. Both periods use the arithmetic mean of included event-level PPQ values, including recorded zero values (the recent calculation ignores invalid or negative PPQ). This descriptive statistic is distinct from the pooled benchmark-relative Quest efficiency metric.

### Local build

From the repository root, with Python 3 installed:

```sh
python -m pip install -r requirements.txt
python build.py
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000). Update the workbook and rerun the builder whenever source results change. Preserve the existing event-sheet structure, metadata and identity mappings. No additional spreadsheet columns are required for the browser-calculated assessment metrics.

## Architecture and deployment

| File | Role |
| --- | --- |
| `alliance-mobilization.xlsx` | Source event records, metadata and identity maintenance |
| `build.py` | Workbook parsing, validation, canonicalization and data generation |
| `generate_share.py` | Static share pages and branded Open Graph preview PNGs |
| `data.js` | Generated browser data |
| `shared-ui.js` | Shared number/date formatting, escaping, sort normalization and outline icon vocabulary; loaded before page scripts |
| `chart-ui.js` | Shared chart tooltip, marker rendering and responsive layout/scroll-hint observers; initialized once with the application root |
| `analytics.js` | Shared event analytics, historical and recent profile metrics, classification, scores, performance signals, signal filtering/sorting, attention-centre grouping, player assessment summaries and period-row preparation, and player-directory ranking/filtering/sorting, and native-unit event comparison preparation and scaling, player comparison preparation, numeric reference differences, dashboard leaderboard eligibility, leader selection and top-ten sorting; independent of the DOM |
| `app.js` | Routing, shared rendering, analytical caches, filtering, page state and Compare event binding |
| `compare.js` | Compare state, subject selection, event and player comparison rendering; analytical comparison models supplied by analytics.js; loaded before app.js |
| `dashboard.js` | Dashboard rendering, assessment-period and sorting state; analytical leaderboard supplied by analytics.js; loaded before app.js |
| `events.js` | Events overview and event detail rendering, event-specific distribution, metric and result-listing state; shared analytical models and application controls resolve at call time |
| `players.js` | Player directory and profile rendering, independent directory sorting/filtering and per-player assessment-period state; shared assessment adapters and routing remain in app.js |
| `signals.js` | Signals workspace rendering, attention centre and matrix review state; shared assessment presentation and route orchestration remain in app.js |
| `AUDIT.md` | Historical assessments, implementation log and verification evidence |
| `METHODOLOGY.md` | Detailed formulas, worked examples, KPI glossary and event analytics definitions |
| `DESIGN.md` | Visual system, layout and interaction standards |
| `tests/website.spec.js`, `tests/compatibility.spec.js`, `tests/performance.spec.js`, `tests/validate-data.cjs` | Browser, accessibility, runtime and data validation |
| `styles.css` | Shared design tokens, components and responsive layout |
| `index.html` | Static page shell and navigation |
| `requirements.txt` | Python dependency specification |
| `.github/workflows/update-data.yml` | Automated data generation and Pages deployment |

The versioned classic-script order is `data.js`, `shared-ui.js`, `chart-ui.js`, `analytics.js`, `compare.js`, `dashboard.js`, `events.js`, `players.js`, `signals.js`, then `app.js`. Workspace scripts initialize independent state before app.js and resolve shared application helpers at call time. Players' requirement lookup maps use already-loaded workbook data. app.js owns initialization, routing, cross-workspace assessment caches and delegated interactions; chart UI is initialized once. These are responsibility boundaries, not independent ES modules or lazy-loading boundaries. All scripts are versioned and deployed together.

### GitHub Pages deployment

Configure **Settings → Pages → Source: GitHub Actions**. The workflow at `.github/workflows/update-data.yml` runs on pushes to `main` that change the workbook, builder, frontend assets, requirements or workflow itself. It also supports manual execution via **Actions → Build and deploy → Run workflow**.

The workflow installs dependencies, runs `build.py`, commits changed `data.js` back to `main` using the Actions bot, prepares the static Pages artifact, generates the static share pages and preview cards from the current data with `generate_share.py`, and deploys it. Bot-generated data commits do not trigger another workflow; `data.js` is intentionally excluded from the push path filter. The published HTML substitutes the current Git commit SHA (including any generated-data commit) for `__ASSET_VERSION__` to invalidate cached assets. The source HTML retains the placeholder.

The repository contains three workflow definitions: Validate website, Build and deploy and Measure production delivery. A historical `pages-build-deployment` entry in Actions is GitHub-managed branch-deployment history, not a repository workflow file; retain the GitHub Actions publishing source and do not remove historical runs merely to hide it.

The separate read-only **Measure production delivery** workflow runs after successful main-branch Build and deploy runs, on main-branch changes to the probe script or its workflow, and can be dispatched manually. Probe-only changes do not redeploy the site. It requests the deployed HTML and its versioned stylesheet and ten JavaScript assets with identity and gzip encoding, records actual response encodings, encoded/decoded body bytes, SHA-256, cache headers, conditional GET status and descriptive request timings, and publishes a summary, `PRODUCTION_DELIVERY` log record and JSON artifact. It verifies a common deployment SHA in the served HTML, equal decoded content across encoding variants, and stable HTML across the measurement. It does not configure caching or compression, request Brotli, measure browser cache hits or field Core Web Vitals, or prove that query-versioned URLs are immutable. The served SHA is evidence of what was observed, not a guarantee of the latest deployed revision. The source preflight tests the probe against a local HTTP fixture without accessing production.

Documentation-only changes do not trigger deployment. Normal data maintenance consists of replacing the workbook and merging the update; normal frontend changes should be reviewed through pull requests before merging.

## Automated website validation

The compatibility route scan also checks a 320 CSS-pixel viewport, document reflow and the geometry of header and sharing controls. This supplements normal desktop, tablet and mobile coverage; it is not a real browser-zoom or physical-device test.

Both radar types share centered icon and two-word labels with exact values underneath, including responsive SVG label scaling. Comparison redraws reapply measured label positioning and register the replacement SVG for responsive sizing, including period changes and series visibility controls. Forced-color mode supplies system-colored focus, selection and radar cues; existing system-theme and reduced-motion behavior remains. Physical high-contrast and assistive-technology review remains necessary. Visualization checks include keyboard focus on chart points, radar axes and grouped distributions, preserving exact accessible values, independent graphical colors and visible zero/unavailable distinctions. Comparison value-row symbols and adjacent numbers are checked against the opaque chart surface at 3:1 and 4.5:1 respectively, with matching subject paint across two- and three-player comparisons in both themes. Event outcome card text checks cover names, dates, subject/metric labels, points, placement, reference labels and differences at 4.5:1 against their opaque surfaces, including two-event reference-order reversal and three-event fixtures in both appearances. See DESIGN for the chart interaction contract.

The **Validate website** workflow runs on pull requests targeting main and can be launched manually in Actions once it is on the default branch. It checks JavaScript syntax, rebuilds the workbook data without committing it, validates basic event/player identity integrity, and runs the full Chromium regression suite at desktop (1440×900), tablet (768×1024) and mobile (390×844) sizes, plus focused Firefox desktop and WebKit mobile-emulation compatibility and accessibility checks.

For pull requests, analytical parity is a required preflight check: the target commit's existing validator runs against both target and proposed analytics.js using the same regenerated data.js. Every existing fingerprint must match. Workbook-only updates are therefore evaluated against their new data rather than a frozen historical fingerprint. The proposed validator also runs separately, allowing additional coverage. The gate fails on missing, duplicate or changed fingerprints and is self-tested independently. Locally, after regenerating data, run `node tests/check-analytical-parity.cjs <full-base-commit-sha>`. Manual workflow dispatch runs the ordinary analytical validation and gate self-test but has no pull-request target for comparison. Intentional methodology changes require a separately agreed parity-contract migration; do not bypass the gate.

For duplicate-only stylesheet consolidation, use a `refactor/css-parity-` branch. CI compares the target stylesheet and candidate using the browser CSSOM and permits only removal of identical earlier style rules whose later copy is retained in the exact same chain of CSSOM-normalized media conditions (including root scope). Media group boundaries and all other at-rules remain unchanged. The opt-in suite also compares selected computed properties and element geometry on eight populated routes in both appearances across all five browser projects. Both stylesheet variants are served at their normal stylesheet URL in fresh matched documents; never swap an active stylesheet in a rendered document. The Appearance menu is additionally measured open on the dashboard in both themes. Before each snapshot, activate the document, park the pointer at the same noninteractive viewport corner, blur focus and assert neutral hover state so that browser tab changes cannot introduce mismatched interaction styling. It is not a screenshot or exhaustive interaction equivalence guarantee. Intentional design changes are not duplicate-only consolidation. For a local parity run with the target commit available, set `CSS_PARITY_BASE_SHA` to its full commit SHA and run `npx playwright test css-parity.spec.js`.

The full Chromium regression suite covers all seven canonical page types, including event and player details, plus legacy event redirects, check page headings, key content, browser errors and horizontal document overflow, and exercise navigation, independent event distribution controls and the requirement filter. Additional responsive assertions verify the dark canvas, hamburger behavior and search width, equal-width leader cards on desktop/tablet, stacked mobile leaders and event metrics, and metric chart selection with visible notes. Full-page screenshot appearance still requires visual inspection. Representative event and player IDs are selected from the current dataset rather than hardcoded. Full-page and targeted interaction screenshots are written to screenshots/<viewport>/, and HTML reports and failure traces are uploaded as Actions artifacts for seven days, including on failed runs where available. These are review screenshots, not pixel-comparison baselines.

To run locally with Node.js 22 and Python installed:

```sh
python -m pip install -r requirements.txt
python build.py
node --check shared-ui.js
node --check chart-ui.js
node --check analytics.js
node --check app.js
node --check compare.js
node --check dashboard.js
node --check events.js
node --check players.js
node --check signals.js
node --check data.js
node tests/validate-data.cjs
node tests/validate-analytics.cjs
node tests/validate-analytical-parity.cjs
npm install
npx playwright install chromium firefox webkit
npm test
```

Playwright starts a temporary local HTTP server. The test process runs Node.js 22; the workflow pins its runner and action versions. Automatic npm caching remains disabled until a verified lockfile is committed. CI pins Ubuntu 24.04 LTS and Playwright 1.56.1 to avoid unsupported operating-system changes from the ubuntu-latest runner alias. Upgrade the runner and browser dependency together after verifying compatibility; a generated npm lockfile should be committed after dependency resolution is verified, then CI switched to npm ci. No test assets are published to Pages. The existing deployment workflow and branch protection are unchanged; review required-check and branch-protection settings separately before changing them, including compatibility with the generated-data bot workflow.

### Cross-browser and accessibility checks

The focused compatibility suite runs on all five configured browser/viewport projects; Firefox and WebKit run only this suite, not the complete Chromium interaction regression. It checks canonical routes, populated comparison states, keyboard navigation, native disclosures and document reflow. Axe-core 4.10.3 scans WCAG 2.0/2.1/2.2 A/AA tagged rules on the seven canonical routes and populated comparison states. Separate expanded-state observations cover both Event detail analytical disclosures together and populated Compare events additional analysis in both appearances, with native keyboard activation, visibility, focus, document reflow and full-page screenshot checks; original collapsed route scans remain intact. Reports record the actual violations, affected nodes, impacts and incomplete checks by route and project; results are attached and uploaded as `accessibility-baseline-<project>` artifacts. The Signals matrix additionally checks actual visible rowspan header text for obstruction at full-table scroll endpoints in both appearances. Confirmed violations and unresolved prohibited-ARIA-attribute checks fail CI. Historical findings, the final rollout evidence and outstanding manual verification are recorded in [AUDIT](AUDIT.md#current-status). Other incomplete checks remain reported for manual review; scan errors and failed compatibility assertions fail CI. To run only this suite: `npx playwright test compatibility.spec.js`. WebKit mobile emulation on Linux is not physical iOS Safari. Real-device, screen-reader, manual keyboard/zoom testing and complete WCAG compliance remain outstanding. The runtime performance baseline is measured separately below.

### Runtime performance measurements

Run `npm run test:performance` after installing Chromium and the Python requirements. A separate serial CI step measures Chromium Desktop (1440×900) and Mobile (390×844) with three fresh browser contexts per profile. Each sample records local cold navigation timing, first contentful paint, last observed LCP candidate and layout shift total within the initial observation window, resource transfer/encoded/decoded sizes, Chromium main-thread task and script duration, and in-app route transitions to populated event/player/Compare views using render-readiness plus two animation frames. Reports contain all samples, medians, browser and viewport metadata, raw/gzip/Brotli estimates of the principal source assets, and the original source revision when available. Timings are descriptive, not blocking budgets: validate the measurements and functional readiness, then establish budgets from repeated comparable runs. Reports are uploaded as `performance-baseline`. CI additionally emits a compact `PERFORMANCE_BASELINE` JSON record per profile in the job log and a readable job summary, including medians, sample ranges/counts, generated data SHA-256, runner/browser/viewport identity, revision and source-asset totals. Raw per-sample/resource reports remain authoritative. The separate analytical-call diagnostic uses three fresh warm sessions per profile, instrumenting selected synchronous analytical functions only after initial navigation. It records call counts and inclusive durations for representative routes, filtering, search, attention selection and event/assessment controls. `ANALYTICAL_CALL_DIAGNOSTICS` log records and `analytical-calls.json` artifacts complement, not replace, the unchanged uninstrumented baseline. Nested durations overlap; never sum them or infer whole-route savings from the probe. The same isolated sessions emit `RENDERING_DIAGNOSTICS` log records and `rendering-diagnostics.json` samples: Chromium CDP layout/style-recalculation counts and durations, task/script duration, application element counts, child-list mutation counts and direct root replacements, plus total and unhidden event-result rows. Action intervals include automation, readiness and two animation frames, not isolated rendering time. Mutation counts include moves as removals and insertions and are not unique-element counts. Event-result search/reset are also measured. The uninstrumented baseline remains unchanged. Dashboard, Signals and player profiles share one lazily constructed performance signal report for the current document's static workbook snapshot, through `performanceSignalReport()` in app.js. Consumers must treat it as read-only; filters and sorting operate on derived arrays. A full reload initializes a new cache. The pure `buildPerformanceSignals(data)` remains uncached for independent inputs and analytical parity. Diagnostics require zero repeated signal report builds after the initial dashboard load; the browser regression checks one build per document, equality with fresh analysis, no mutation and reload behavior. Compare like data, browser, runner and measurement protocol; do not treat single-run timing differences as proven regressions or gains. The unthrottled local Python HTTP server does not represent GitHub Pages compression, network latency, field Core Web Vitals or real mobile hardware. LCP/CLS observations are limited to the defined lab window; no INP is inferred. No production runtime dependency is introduced.

## Documentation maintenance

Keep the four documents in sync with each pull request. Each has one primary responsibility:

| Document | Owns |
| --- | --- |
| [README](README.md) | Current website capabilities, navigation, data maintenance, architecture, build, deployment and testing procedures. |
| [DESIGN](DESIGN.md) | Current visual, interaction, responsive and accessibility standards. |
| [METHODOLOGY](METHODOLOGY.md) | Current definitions, eligibility, formulas, aggregation, interpretation and worked examples. |
| [AUDIT](AUDIT.md) | Dated assessments, decisions, PR evidence, measured outcomes and unresolved verification. |

For actual acceptance testing, follow the [manual acceptance protocol](ROADMAP.md#manual-acceptance-protocol) and record dated task observations in AUDIT. It covers visual/interaction/accessibility, physical devices, assistive technology, Discord sharing, production observations and uncoached governor/leadership comprehension. Automated results remain separate from manual outcomes.

- Maintain the first three as topic-based current-state references; revise the existing section rather than appending a new rollout note. Use present tense for shipped functionality and explicitly label proposed work.
- Put dated decisions, superseded approaches, validation results and evidence in AUDIT, newest first. Link to the relevant PR and run; distinguish automated validation, visual inspection, deployment and manual testing. A successful merge does not create a new audit score.
- Give each detailed rule one authoritative home. Cross-reference rather than duplicating color palettes, formulas or test results. Retain short orientation summaries where they help readers.
- Use consistent sentence-case headings, one H1, ordered heading levels, descriptive link text, and tables for structured reference data. Preserve exact interface labels, code identifiers, units and explicit missing-data handling.
- Review affected documents before requesting merge; update the audit status after verification. Do not invent evidence or silently change calculations. No documentation-only PR should change generated data or production behavior.

## Contribution and validation workflow

See [CONTRIBUTING.md](CONTRIBUTING.md) for impact analysis, semantic test assertions, preflight and complete validation requirements. `npm test` remains the full browser suite; `npm run test:staged` prioritizes changed-area tests, proves complete disjoint test coverage before executing, and then runs all remaining browser tests. The serial runtime performance gate remains separate. GitHub Actions builds and verifies the data and share previews once, checks that the five browser projects form a complete disjoint test matrix, then runs change-aware staged validation independently on each browser runner. The serial runtime gate runs on its own runner. Each job installs only its required browser; generated files are shared by artifact, while test evidence is uploaded per project. The unchanged `Website validation` required-check name is the aggregate gate and succeeds only when build, every browser project and runtime measurement succeed. Superseded runs are cancelled. Cache dependency downloads, never test results. Compare wall-clock and runner-minute measurements before claiming savings.

Expanded event comparison evidence uses one continuous surface: Contribution distribution, Contribution profile, Recorded results and Data quality. All three native-unit evidence tables share equal subject columns and a consistent label column; two and three subjects use the same structure without a separate delta column. Numeric reference differences remain available in tooltips. Narrow screens contain table scrolling within each named region.

### Shared comparison tables

Listings and analytical comparison tables share the table header, divider, numeric alignment, focus and spacing contract. At up to 900px, each Compare evidence table and player Recorded results table uses the existing Compact / Full table control. Compact stacks metric labels above all selected subject values (and the existing two-player difference); Full retains all columns, a sticky metric column and contained horizontal scrolling. Preferences are independent per comparison table and persist across comparison selections during the page session. No sorting, search or pagination is added to fixed-order analytical tables.

Comparison subject columns align all values to the same right edge in Full table, including textual recorded metadata; Compact retains left-aligned subject stacks. Plain values and tooltip controls share a 44px minimum content height. The Signals matrix uses the six canonical two-word metric names with centered stacked icons and the respective Reliability or Contribution foreground colors in both appearances. Directional signal colors remain independent.

The full Signals matrix uses explicit nine-column allocation and a 1080px minimum width, retaining canonical metric names, all six signal columns, aggregate and exceptions. Desktop regression coverage targets 1280, 1440 and 1920 CSS px without horizontal scrolling; narrower views retain contained full-table scrolling and the existing Compact option.

### CI browser installation

The website validation workflow uses `scripts/install-ci-browser.sh` for browser and serial runtime jobs. On GitHub-hosted Ubuntu runners it temporarily isolates dedicated Microsoft-only apt feeds, restores them on exit, and retries Playwright dependency installation and browser downloads independently (two bounded attempts each). Package signature checks and all required validation gates remain enabled.

### Appearance refinement

The approved [contextual color philosophy](DESIGN.md#color-philosophy-and-graphical-encoding-authoritative-target) governs future visual decisions. The first rollout establishes graphite surfaces, adaptive gold cut-out shield, matching fixed app/favicon/share assets and neutral primary navigation selection. Dashboard now uses neutral leader/ranking typography and supporting bars, with gold reserved for the Overall bar and latest attainment marker; Events overview/detail use neutral metric typography and borders, neutral historical lines and gold latest available markers; Players, profiles and Signals use neutral category typography and icons, a gold individual radar and neutral attainment history with gold latest marker. Compare uses gold for focal/reference A, steel blue for B and purple for C, consistent subject-colored selector headings and tinted borders, neutral inputs and category headings, and distinct contrast-safe text/graphic variants. Light primary/secondary text is #49525C/#5D6772; fixed icons and previews use the cool graphite #303945 field with unchanged gold shield geometry. `python generate_share.py` generates the four raster icons and share pages before local validation or deployment; the canonical SVG remains tracked. No analytical changes.


Cool graphite refinement: consistent blue-undertone neutral surfaces (light canvas #F1F3F5, white panel, recessed #F3F5F7; dark canvas #191E24, panel #252C34, recessed #20262E). Light secondary #5D6772 rather than candidate #606B76 preserves contrast headroom. Gold identifies Overall score bars and focal graphical observations; steel blue identifies supporting event metric bars, Players/Signals coverage and points-share distributions. Entry-share attainment distributions remain neutral. Reuse 4px ten-segment bars; reference markers neutral. Event percentage scales are 0–100 except attainment (minimum 150%, rounded upward in 50-point increments as needed, explicit 100% reference). Average points and pooled quest efficiency use highest valid individual result in the corresponding existing event population as scale maximum; no positive denominator means unavailable graphic. These within-event scales are not comparable across events. Overall values retain right alignment, numerical sorting and existing table width; bars hidden at compact widths. No scoring formula changes. Full CI and manual review pending.


PR #303 correction: analytical preflight 49007556457 detected a changed core digest from added graphical maximum fields. Restore the analytical core unchanged and derive graph-only references in the event presentation layer using matching valid populations. Keep parity checks intact. Synchronize fixed icon fields to #303945, browser/manifest dark panel #252C34 and canvas #191E24, generated assets through the existing generator; gold and geometry unchanged. Future palette changes must review all dependent assets and metadata. Revalidation pending.


Semantic and editorial consistency refinement: light positive text #21754D (white-only #237A50), mark #26935E; negative text #B24450 (white-only #B34450), mark #D45A65. These are contrast-adjusted clean emerald/red Option B variants; dark semantic palette unchanged. All page headings use neutral primary typography in both themes; gold is reserved for brand and graphical focus. Assessment coverage uses the shared steel-blue supporting mark on Dashboard, Players and Signals; assessed classification distribution bars use the same mark, unavailable stays neutral and hatched. Gold principal bars remain contrast-safe #A77A10 on light tracks; retain independent role tokens even when values coincide. Color follows analytical meaning, not route or metric category. No geometry, classification, scoring, branding or data changes. CI pending.


Page-title refinement: restore neutral primary typography on all routes, including Dashboard, Event detail and Player detail, in both appearances. Gold remains for brand identity, focal graphical observations and principal scores, not general page headings. Dashboard latest attainment value remains neutral with gold marker. Performance leader bar colors are unchanged pending agreement on supporting steel-blue treatment. Preserve all layout, semantic outcome colors and analytics. Validation pending.


Kingdom membership qualification: see [KINGDOM-DATA](KINGDOM-DATA.md) for the optional independent evidence import, source contracts and reconciliation safeguards. Existing AM scores and browser data are unchanged; review-only output is not published.

### Participation history on player profiles

The year-grouped participation timeline above the sortable Event history table displays recorded AM events in workbook order using the existing public profile mapping, with annual summaries, standard disclosure icons and expandable years. The legacy participation basis remains active until a complete reviewed membership/ownership matrix and scoring-impact review are approved. A recorded result, excluded result, mixed recorded/excluded evidence and no recorded result are distinct states. A missing row does not establish non-participation or kingdom membership. The membership-aware renderer distinguishes confirmed membership, confirmed absence, observed presence, probable membership/absence and uncertain membership when separately approved event-specific evidence is available. The private snapshot review produces estimates without inventing exact migration dates; it is not automatically deployed. Excluded rows remain excluded from performance evaluation; the original sortable table and data are unchanged. Tiles link to event details and wrap on narrower viewports. Labels are localized in all five interface languages. No private kingdom identity or membership data enters the website through this feature; a future membership-aware extension requires approved, event-scoped membership evidence and separate publication review.

### Localization completion gate

The tooltip and dynamic-copy pass extends localization to analytical axis labels,
methodology helpers, comparison search, evidence strings, pagination and
performance findings. Translate all authored interface content in the five
catalogs; leave game names, governor IDs, brand names, underlying analytical
keys and raw source values unchanged. Never translate arbitrary rendered names
or HTML. The partial-translation notice remains until every route, state,
tooltip and legal language version has been audited. Published legal notices remain subject to the outstanding substantive verification documented in PRIVACY-REVIEW.md. Known remaining review areas
include composite profile/radar methodology text, attention-centre methodology,
dynamic event-distribution captions, rank/change phrasing, accessibility
announcements and legal equivalence. Passing the targeted regression checks is
not proof that no English text remains.

The 13 December 2026 follow-up extends the catalog to 685 authored keys per language, including event history headings, reward names, rank changes, comparison quality labels, Signals navigation, page titles and invalid-route messages. The catalog build checks literal authored UI keys and static localization markers in source files as well as key/placeholder parity. Dynamic keys and interaction states continue to require browser regressions. The existing five-language control test includes reward labels, history headings, navigation, comparison quality rows and missing routes. The notice remains a truthful limitation, not a claim of exhaustive linguistic verification. Scoring, original data and legal publication gates are unchanged.


### R06 character family coverage and exact name correction

The operator approved confirmed character relationships, including non-AM
characters and confirmed historical relationships, across the full private
register. The collapsed family card now separates current, confirmed with
current ownership not established, and historical relationships. Only exact
confirmed dates are shown; known transfers can identify direction and the
other approved game-name label. Characters without recorded AM results do
not create new scored profiles. The 92-owner review covers 420 qualified
owner/character pairs; 376 pairs are linked to 75 owners with qualified AM
profile anchors. The other 17 owners remain without a safe AM profile anchor.
The resulting 219 profile cards retain separate scores; no private governor
IDs, evidence or master workbook are part of the public export.

The actual Excel correction changes June and July 2026 from świoniu to
swioniu, moving exactly two results between these existing legacy profiles.
The commit description said swionio, but the workbook cells are authoritative.
All 1,191 event rows and numerical source values are preserved. Replaying all
300 assessments and 112 signal entries at the current release checkpoint confirms that only these two profiles and
the signal for świoniu change. R06 binds to the exact regenerated source;
any additional source changes still fail closed pending a reviewed refresh. The legal notice and private
repository architecture gates remain independent.


### Character family presentation — refined Option H

The collapsed bottom card summarizes total, current, confirmed with unknown current ownership, historical and active-team counts. Main and secondary identities share prominent neutral blocks. Confirmed non-historical characters use the same role-led layout, with ownership status explicitly indicated per character. Farm tables display ownership instead of repeating the farm role, and show six entries initially with one native disclosure for all remaining entries. Desktop/tablet use paired columns from 768px; mobile stacks without horizontal overflow. Joint teams reuse the role-led layout, remain separate from individual characters and never imply ownership transfers or combined scoring. Historical relationships show former roles; former teams and date-ordered history are separate disclosures. Unknown dates remain unknown. No data, scoring, privacy gates or analytical colors change.


### Confirmed ownership status correction

The operator confirmed that previously qualified current families must not be marked uncertain solely because ownership dates are missing. Re-review of the full private master and earlier leadership decisions updates 237 qualified owner/character pairs across 173 existing public profile cards (1125 repeated card entries). Exact unique recorded labels and explicit owner qualification are required; historical, conflicting, explicitly unresolved and legacy “belong or have belonged” records without individual current-owner qualification remain unchanged. Current status does not establish an acquisition date, kingdom membership or scoring eligibility. No name, role, date, opaque key, history, team, row selector or scoring field changes; the public producer output is exactly identical outside characterFamilies. The private evidence and internal identifiers are not committed.


### Final qualification and exception-only presentation

The original leadership confirmation on 12 December explicitly establishes all 45 Andzia characters as belonging to one player: one main, one secondary, 43 farms. The working register's broader 'belong or have belonged' wording was an over-conservative paraphrase. Corrected 38 distinct relationship statuses consistently in 36 existing cards (1,368 repeated entries); preserve exact names, roles, dates and prior-owner history. Ten distinct character keys remain genuinely unresolved for present ownership: eight formerly confirmed Broutch farms (the operator confirmed they were his farms; departure is not proof of transfer) and two LanweiiF-family farms with explicitly unresolved present ownership. No acquisition date or score inference. Normal confirmed ownership is the default and is not labeled; only uncertain present ownership is displayed in neutral text beneath the character name, including in joint contexts if applicable. Keep historical roles separate, six-row progressive disclosure, paired responsive layout, neutral colors and standard keyboard disclosure controls. Counts use label-first localized text to avoid incorrect singular/plural forms.


### Native name-transition reconciliation (post-release audit)

Full review of 444 ownership rows, 446 role records, 818 character references, 2,145 name observations and 67 observed name changes identified seven duplicate public opaque character keys representing already-qualified physical characters. Consolidate only family context: ANS has three physical characters (original main renamed ANS FARMأ), Mr Chess has six (ᵂᴵMrChess renamed 亗Mr Chess亗), Sheeeshhh has three (Angela D Pinili renamed ᴾᴴSheeeshhh), and FIGHTIER has nine. The old FIGHTIER F2, F3, F4 and F5 correspond respectively to FIGHTIERメF6, F7, F1 and F2, not like-numbered farms. Preserve old labels in Character history with unknown exact dates; older AM profile routes and selected-character context remain available. No scoring-profile merge or redistribution. Exact replay proves public producer output outside characterFamilies is unchanged. The two ambiguous name labels KaRa92 and LanweiiiF are not guessed or globally merged; existing separately qualified ownership-period mappings remain in force.

### December 2026 identity qualification (14 December 2026)

`december-2026-qualification.json` records leadership-approved, event-specific row assignments and family context separately from the historical release. The source workbook remains unchanged: the confirmed Ares spacing correction is applied to the published December row only. Qualified existing profiles retain their IDs and historical records; no farms are combined. Confirmed current labels for Mr Chess and the two Symphony farms update display names without rewriting historical event labels. Vɛƭơ and St ArthurDayne remain separate scoring profiles linked only by transfer history. New family cards use opaque character keys. The SILVER main role uses the exact observed December name `乂SILVER乂`; no unconfirmed spelling change is applied. The transcription reference records the approved correction and protected distinctions. Future event-specific identity assignments require independent qualification when continuity is uncertain; this file does not create global automatic name merges.

#### Character transfer name history audit — 14 December 2026

Nine confirmed physical-character transfers had former-name records missing from the receiving family cards (63 entries in total). The release now explicitly records those former names against the existing character keys, without inferring dates or joining scoring profiles. Validation checks every unambiguous two-sided keyed transfer for former-name coverage on every current-character family card and includes a negative control. Unkeyed ms2 F1–F5 transfers remain unresolved; do not infer their successor names.

The December source transcription `Vɛfɗ` is corrected to `Vɛƭơ` during publication; the incorrect spelling is not a historical alias.

### Mobile touch and viewport regression coverage

The document root suppresses horizontal overflow and horizontal overscroll without disabling pinch zoom or intentional local scrolling. Search input uses a 16px font at mobile widths to avoid automatic iOS focus zoom. Search result activation survives input blur during a touch gesture; a swipe is not treated as selection. Touch-enabled Chromium and WebKit compatibility tests check tap navigation with intervening blur and root scrolling at 320, 390 and 430px across the main routes.

Physical-device follow-up: global search now activates completed touch gestures directly, even if the virtual keyboard dismisses and no synthetic click follows. Movement, changed hit target or scrolling cancels activation. All input, select, textarea and editable fields use a minimum 16px font on mobile/coarse-pointer devices; native pinch zoom remains enabled. Regression suppresses the click and checks visible control font sizes across routes.

### Unified character identity

The bottom profile module combines keyed, confirmed previous names and ownership history for the selected character with historical AM names, explicitly labelled as observations. It preserves qualified family and team disclosures and renders a minimal name-history fallback for profiles without approved family data. Global search, comparison, directory and Signals use the same name projection; ambiguous names may match multiple distinct scoring profiles, never join them or create redirects. No scoring calculation or assignment changes. All five locales and responsive layouts are covered by regression tests.

Identity search uses Unicode NFKD, case-insensitive comparison, combining-mark removal and a curated map of extended Latin and visually similar Greek/Cyrillic characters. Search-only folded keys also ignore spacing and non-letter/number separators; literal current-name matches retain priority. For example `swioniu` finds `świoniu`, `Veto` finds `Vɛƭơ`, and `Symphony` finds `Symphоny`. Collisions return separate profiles; folding never changes stored names, ownership, redirects, character keys or performance data. Global search, directory, comparison and Signals share the same matcher. No arbitrary typo/edit-distance matching is introduced.

### Dedicated search results and consistent controls

Submitting global search without selecting a suggestion opens `#search?q=...`, a relevance-ranked list backed by the same identity matcher as global search and comparison. Selecting a suggestion still opens its profile directly. The query is encoded in the URL, survives reload and browser navigation, and can be copied with the existing share control. Directory performance filters and sorting are independent of search-result state. All sortable table headings, including the Signals aggregate, use one fixed-size SVG with states controlled by `aria-sort`. Requirement attainment distributions on the event overview, event detail and event comparison use Entry share / Point share labels and the established accessible tooltip pattern. Entry share uses all recorded account entries; Point share uses reconstructed valid points. Calculations are unchanged. All new labels and explanatory text are localized in EN, DE, ES, FR and PL.

### Confirmed Chess display correction (14 December 2026)

`Mr Chess` is the mobile display variant of `亗Mr Chess亗`. The approved November row (rank 54, 2,310 points, 14/14 quests) is joined to the original main-character profile `ᵂᴵMrChess`; the December qualification uses the canonical name. The protected baseline remains byte-for-byte unchanged. The gate accepts only the confirmed November label variant before comparing the entire historical event dataset; all other historical fields remain protected. The canonical and mobile URL variants resolve to the original stable ID. The five farms retain their own results, and only `ᵂᴵMrChess` is a genuine former name. Tests verify exact historical row parity except for this approved assignment and label, and reject point changes on the corrected row.

## Hybrid append-only event maintenance — 14 December 2026

The approved R07 projection is pinned to the original ten-event input. `approved-hybrid-source.js` is the exact already-public raw workbook snapshot at PR #368; it is a build-only reference, not a second private database or additional Pages asset. The build replays the approved historical ownership and hybrid releases before appending later event sheets. A normal new monthly event can be appended without rewriting the approved workbook history or allocating replacements for existing assessment IDs. Exact unambiguous continuation in the legacy importer may reuse an existing assessment; ambiguous, historical, renamed and unqualified matches are preserved separately for qualification, without a fabricated physical character reference. Imported-context addresses are deterministic, not evidence of ownership. Historical corrections, changes to approved relationships or scoring, and contradictory rows still require a separately reviewed release. Existing historical legacy windows are frozen at the approved snapshot for later imports rather than extended as missed events. Do not infer earlier membership from that cutoff. CI exercises the actual baseline and two fictional appended events, route stability, result conservation and rejection of altered historical input.

Future Performance Hub and administration concepts are recorded in [ROADMAP.md](ROADMAP.md#kingdom-3662-performance-hub--future-architecture-14-december-2026); they are not current implementation scope.

#### ms2 physical name continuity (14 December 2026)
The post-R07 qualification overlay validates seven in-scope confirmed mappings; the renamed characters use existing exact physical keys, including ms2 F1 → Aresfff1 → ・Icefarm・ → Aresf0. Historical F1/F3/F4/F5 profiles retain their own result rows, assessment IDs and periods. F2 was explicitly removed from active identity qualification and family histories because it is now in another kingdom. Its frozen November 2025 event record remains unchanged to preserve historical results; immutable release snapshots are not rewritten. The overlay updates the current farm display label and search names only, and never changes points, quest counts, membership or historical event assignments. The confirmed Ares main-profile name sequence spans the established physical-character transfer: RamONa/Aresツ on the earlier main, ✗ Ares ✗/・Iceball・/・Ares・ on the former ms2 character. Both exact and append-only builds use the same overlay.

#### Role-aware sharing refresh
Stable assessment routes now select one of six shared role images using the same Lucide path table as the header. Metadata distinguishes historical and joint contexts and explicitly labels assessments without recorded results. The fixed dark preview uses current CSS tokens, not independent historical HEX colors. Existing legacy/recovery and mode-specific comparison URLs are retained. Social images and crawler metadata remain English; arbitrary comparison subject combinations and multilingual crawler previews are not implemented. The browser continues to use its existing locale preferences.

### Post-release visual refinement (PR #382)
Global search, the dedicated search workspace and Compare player selection share a neutral identity-result component with role symbols, assessment-period groups and former-name match explanations. Groups follow the highest-ranked match; within each group ranking is preserved. Exact stored names and assessment IDs are unchanged. The search workspace exposes current, previous and (when applicable) unqualified profile scopes in the URL; empty-result profiles can be opened through global search but cannot be selected in Compare. Compare retains direct typing and keyboard navigation: desktop/tablet use a wide panel below the slot grid and narrow screens use a nonmodal viewport-adaptive bottom sheet with the actual combobox input retained. Player directory counts use profile terminology; the performance distribution retains its original broader analytical population and includes unrated profiles. Legal visual captures cover five languages and both themes; substantive legal review remains separate.
