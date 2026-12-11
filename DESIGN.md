# Design system · Alliance Mobilization

This document owns current visual, interaction, responsive and accessibility standards. Functionality and operating procedures belong in README; calculation definitions in METHODOLOGY; dated decisions and validation evidence in AUDIT. Apply standards incrementally and verify the actual implementation; do not treat this reference as a claim of full migration or compliance.

**Documentation:** [README](README.md) · [Design system](DESIGN.md) · [Calculation methodology](METHODOLOGY.md) · [Audit and improvement record](AUDIT.md)

## Appearance

The website brand mark is a rounded adaptive Contribution-gold tile (#AF8530 light / #E8C66D dark) with transparent numeral cut-outs, using the existing monogram mask (`icons/logo.svg`) subtracted from the decorative pseudo-element's gold field. Preserve the 3662 paths with a 6.8-unit rounded stroke. The favicon, app icons and social previews retain the invariant gold field and blue-slate glyph; small analytical gold text retains an independently verified foreground. The Dashboard link keeps its accessible name; the decorative mark is hidden from assistive technology.

Use one semantic token system for dark and light appearance. Dark uses a blue-slate canvas (#131C28) and blue-slate reading surfaces (#222E3D); light uses a restrained neutral-cool canvas (#F1F3F6), neutral white reading surfaces (#FFFFFF), medium slate primary text (#5B6B7E), muted slate secondary text (#5C6B7B) and contrast-oriented semantic gold, blue, violet, turquoise, green and red. Keep geometry, icons, typography, spacing and metric semantics identical. Light surface hierarchy is canvas → white card → recessed control track → white selected control. Use subtle low-opacity elevation on standalone cards and selected controls, never on nested transparent modules. Avoid heavy dark-derived popup shadows; use the theme's elevation token. Reduce overlapping radar area opacity in light mode while retaining strokes, markers and semantic colors. Both appearances use paired semantic tokens for surface elevation, control selection, radar fill opacity, graphical accents and navigation; dark selected surface #2E3B4D, light selected control #FFFFFF. Light analytical foregrounds: Reliability #396CA0, Contribution #896110, comparison violet #8056A9 and teal #237270, positive #287448 and negative #B04255. Neutral chart marks use #628FBC; leader progress marks use steel blue #628FBC and antique gold #AF8530, separately from their darker text colors. Comparison graphic marks use #9F7BC2 and #439691 in light, and the corresponding subject foregrounds in dark. Graphical outcome icons use #469B71 and #CE697B where text labels or directional symbols provide equivalent meaning. Use a shared primary foreground for neutral recorded and summary KPIs, with the contrast-safe outcome foregrounds for directional counts. The legacy large-text display-neutral token and graphical text overrides are removed. Signals and Dashboard share this contract; attention counts retain their meaningful status colors, assessment coverage and classification counts use primary text, distribution percentages use secondary text, and listings retain dimension foregrounds. Graphical signal markers and chart accents remain independent. Player and event profiles use primary text for neutral recorded values, matching semantic dimension foregrounds for score/metric headings and values, and outcome text foregrounds for aggregate changes. Unavailable player scores use secondary text; stable aggregate changes use primary text. Preserve independent chart colors and selected event metric treatments. Dashboard neutral KPIs use the primary foreground, leader values match the dimension label foreground, and pulse counts use the semantic outcome foreground; brighter progress marks remain independent. Compare likewise follows this hierarchy: each subject name and headline value use the same contrast-safe subject foreground in both appearances. Size and weight establish hierarchy; brighter graphical tokens are reserved for the corresponding marks, not the headline numbers. Apply this relationship consistently to KPI modules rather than assuming a lighter large-text token is always desirable. The minimum large-text contrast is 3:1; smaller labels, units and compact values retain 4.5:1. Maintain stronger foregrounds at narrow breakpoints where values become smaller. Preserve established semantic assignments and validate actual rendered contrast, including interaction states. Check representative text token pairs against each appearance's panel, canvas and selected surfaces at 4.5:1; graphical mark tokens against panel and inactive track at 3:1. These token checks complement, rather than replace, rendered accessibility testing. Shared tint and neutral-overlay RGB tokens adapt translucent component treatments. Native controls use the resolved color-scheme. Default to Automatic (follows device settings); explicit Light or Dark persists locally. Apply before stylesheet loading and respond to system changes only in Automatic mode. The header contains a compact 44px outline-icon disclosure with native labelled radio choices, combined sun-and-moon / sun / moon outline icons, selection checkmark, visible keyboard focus and Escape dismissal. Narrow layouts reserve space for search and the mobile menu. Verify both themes independently; no WCAG conformance claim from palette or automated scans alone.

## Contents

- [Principles and information architecture](#principles-and-information-architecture)
- [Design tokens](#design-tokens)
- [Shared components](#shared-components)
- [Navigation and interaction](#navigation-and-interaction)
- [Analytical charts and listings](#analytical-charts-and-listings)
- [Page-specific standards](#page-specific-standards)
- [Identity and sharing](#identity-and-sharing)
- [Responsive and quality requirements](#responsive-and-quality-requirements)
- [Maintenance](#maintenance)

## Principles and information architecture

- Neutral by default. Color by meaning. Neutral surfaces, semantic headings, colorful signals.
- Make the result visible first, interpretation second, calculation details available on demand.
- Preserve familiar navigation, readable labels, accessible focus and predictable controls.
- Avoid redundant cards, decorative icons, and new colors without a clear semantic purpose.

Dashboard: alliance summary and entry points. Events: collective results and development. Players: discovery and individual performance. Signals: change and attention. Events is the sole event destination; former Beta routes redirect to canonical URLs. Detail pages retain their parent navigation context. Compare is a dedicated primary destination for understanding differences, with contextual entry from both detail pages.

Use one H1 per route, H2 for analytical sections, H3/H4 for subordinate content. Prefer visible descriptive destinations; native disclosure summaries remain appropriate. Align period selection with its governing heading, keep listing headings stable during filtering, and use subtitles for scope. Do not duplicate every metric label as a heading. Cards contain analytical content or meaningful functionality; contextual metadata remains unboxed.

## Design tokens

### Semantic colors

| Semantic role | CSS token | HEX | Descriptive color |
| --- | --- | --- | --- |
| Background | `--bg` | `#131C28` | Deep blue-slate |
| Panel | `--panel` | `#222E3D` | Blue-slate |
| Raised panel | `--panel2` | `#252A31` | Charcoal |
| Recessed analytical surface | `--surface-recessed` | `#1A2533` | Recessed blue-slate |
| Border | `--line` | `#39495D` | Dark slate |
| Selected | `--ui-selected` | `#2E3B4D` | Elevated slate |
| Primary text | `--ui-primary` | `#F1F4F7` | Off-white |
| Secondary text | `--ui-secondary` | `#ABB6C3` | Cool gray |
| Interaction | `--ui-interaction` | `#B8C2D0` | Silver gray |
| Overall | `--performance-overall` | `#F1F4F7` | Off-white |
| Reliability | `--performance-reliability` | `#8BAED3` | Slate blue |
| Contribution | `--performance-contribution` | `#E8C66D` | Gold |
| Positive outcome | `--outcome-positive` | `#8AD8AF` | Mint green |
| Negative outcome | `--outcome-negative` | `#F0A0AA` | Soft red |
| Stable outcome | `--outcome-stable` | `#ABB6C3` | Cool gray |
| Unavailable | `--outcome-unavailable` | `#8993A2` | Muted gray |
| Analytical reference / threshold | `--chart-reference` | `#ABB6C3` (alias of secondary text) | Cool gray |
| Compare subject A | `--compare-subject-a` | `#F1F4F7` | Off-white |
| Compare subject B | `--compare-subject-b` | `#B79AD8` | Violet |
| Compare subject C | `--compare-subject-c` | `#70C4BF` | Turquoise |
| Brand foundation | `--brand-foundation` | `#34465B` | Fixed icon glyph, blue-slate |
| Brand gold | `--brand-gold` | `#E8C66D` | Gold, invariant |
| Brand primary UI foreground | `--brand-primary` | `#E8C66D` | Theme-adaptable UI accent |

Semantic naming is mandatory for tokens, chart tones, component classes and analytical logic; descriptive color names are documentation only. Analytical thresholds use the neutral `--chart-reference`, aliased to `--ui-secondary`. Violet is reserved for Compare subject B; reference lines are dashed and include an explicit key. Compare subject slots A/B/C retain semantic tokens. The preview generator reads literal semantic colors directly from `styles.css`. Standalone SVG/PNG brand assets and HTML/manifest theme metadata intentionally retain self-contained colors; synchronize those assets when brand or theme colors change. Component-specific neutral surface, opacity and shadow treatments do not encode analytical meaning.

Navigation and selection are neutral. Green/red indicate outcomes, never arbitrary metric identity. Use labels or shapes as well as color. Missing data must not be interpreted as zero. Check contrast on the actual surface, particularly subdued unavailable marks.

### Typography and spacing

Use body text at 14px and the shared heading/supporting-label scale. Use tabular numerals for comparable values; retain readable units and precision. Existing responsive numeric tokens remain in use. Page titles use 34px / 28px mobile, with tighter tracking and a 1.18 line height; section headings use 20px / 18px mobile. Supporting labels and notes remain legible on narrow event metrics. Shared spacing tokens: --space-xs 4px, --space-sm 8px, --space-md 12px, --space-lg 16px, --space-section 24px, --space-major 32px. Apply progressively; avoid changing unrelated layouts without visual review. Shared typography tokens: `--type-page` 34px / 28px, `--type-section` 20px / 18px, `--type-card` 16px, `--type-subheading` 14px, `--type-support` 12px and `--type-chart-axis` 11px. Section-heading clearance uses `--heading-gap` (16px desktop / 12px mobile), major section spacing uses `--section-gap` (32px / 24px), and table header gutters match `--card-padding` (20px / 16px). Keep compact chart labels, featured numbers, identity text and responsive exceptions purposeful; do not normalize every piece of text to one scale.

### Icon vocabulary

Use the shared signalMetricIcons registry and signalMetricIcon renderer in app.js, including optional contextual CSS class. Outline SVGs use a 24×24 viewBox, rounded stroke caps/joins, and inherit semantic color where appropriate. Compact-menu navigation icons are 17px, section headings 18px, card headings 16px, disclosure icons 20px; target stroke is 1.75. Decorative icons are hidden from assistive technology; text or accessible names identify actions.

| Meaning | Registry key |
|---|---|
| Dashboard | dashboard |
| Events / calendar | calendar |
| Players | users |
| Signals / development | signal |
| Overall / assessment | gauge |
| Reliability | target |
| Contribution | bars |
| Profile | radar |
| Distribution | distribution |
| Signal matrix | matrix |
| Attention centre | attention |
| Recorded results | results |
| History | history |
| Ranking / achievement | rank |
| Data quality | database |
| Search | search |
| Information | info |

Retain specialized metric and classification symbols. Do not add icons to every KPI. Use section icons to support navigation and recognition, not replace text.

## Shared components

- Section headings: reuse semantic-heading with shared icon and text; supporting descriptions remain secondary.
- Canvas: html and body both use the solid background token, with dark native controls. Do not use fixed background gradients; full-page screenshots must be visually checked below the fold.
- Cards: distinguish standard content, interactive links/selectors, and expandable supplementary content. Standard cards use a solid panel surface, neutral border, 12px radius and no decorative shadow. Recessed event dimension groups use neutral borders and retain semantic color in headings, values and charts. Existing selected and record treatments remain opt-in. Shared card padding is 20px desktop / 16px mobile for migrated components; major section spacing is 32px / 24px mobile.
- Disclosures: native details/summary, icon, title, optional description, rotating chevron and 44px minimum target (48px on mobile). Keep existing disclosure state and content.
- Information: reuse profile-signals-info and the existing tooltip mechanism. Do not rely on hover alone; preserve focus/touch behavior.
- Segmented controls: shared graphite track, selected segment, aria-pressed, predictable independent assessment periods.
- Tables: readable numeric alignment, stable sorting/filtering, clear result counts, contained horizontal scrolling. Use sticky identity columns on compact screens where implemented, accessible scroll regions, and scroll hints when needed. Do not force a fitted table to overflow.
- Charts: chronological lines, distribution bars, consistent marker/axis treatment; no interpolation of missing observations. Explicit units, period and reference for deltas. Use neutral reference thresholds; violet is reserved for Compare subject B.
- Status: real zero, stable signal (=), unavailable (—), and Not rated are distinct. Signals matrix uses neutral surfaces, colored directional symbols, and dimension-colored group headings.

### KPI strips and analytical dividers

Use `recordedKpi` for recorded-result strips and `chartSummary` for chart headline values and scope captions. Labels occupy a consistent two-line allocation, followed by tabular values and supporting notes. Preserve semantic value and outcome colors. Profile score labels stack their icon above the text on mobile to align value baselines. Event metric rows use their defined narrow-screen layout.

Use one divider at each analytical boundary: the Performance pulse coverage owns the separator below its KPI strip. Within a shared KPI surface, horizontal rules remain continuous and vertical rules stop 8px short of each cell's top and bottom (`--analytical-divider-inset: var(--space-sm)`). The intentional separation adds breathing room rather than a connected table grid. Reserve the existing border space, paint inset vertical strokes, and preserve aligned cells. Apply also to Latest event, responsive recorded-result and aggregate grids, player score/dimension strips, Alliance development and comparison subjects. Keep independent cards, selected analytical tiles, unrelated section spacing, chart references and outer card gutters distinct.

### Proportional bars and metric labels

Use Requirement attainment for an individual points/minimum ratio, Requirement met for the share meeting the minimum, Quest completion for completed/started quests, and Quest efficiency for points per completed quest. Use Average rather than Ø in analytical headings; label record highlights by what was highest or best. Format recorded event date ranges as 9–15 Nov 2026, expanding month/year boundaries when needed and preserving original text when parsing fails. Reserve warning language for actual weaknesses; use Further opportunities for optional refinements. See [METHODOLOGY](METHODOLOGY.md) for precise definitions. Name the comparison event and distinguish selected-period KPIs from full historical trends. Player attainment charts use a neutral cool-gray dashed 100% reference line and an explicit key; chronological points represent recorded event sequence. Use one shared ten-segment horizontal proportional bar with exact fractional fill, rectangular cells (1px radius) and explicit textual values for assessment coverage, classification distribution, event attainment distribution and leader scores. Coverage retains its percentage, denominator and assessed/unavailable counts; it is not a new score. Use a consistent 4px bar height (alias of `--space-xs`), 2px default gap, 3px coverage gap, 1px narrow distribution gap and 1px cell radius via shared analytical-bar tokens. The height follows the 4px structural spacing scale; only the gap and radius micro-dimensions are intentional visualization exceptions. Bars remain aligned to their containing grid columns; avoid thin pill-shaped data bars resembling a scrollbar. Retain true scrollbars for overflow and keep existing semantic fill colors and unavailable hatching. Qualify affected event metrics with excluded-record counts near the value. Keep the existing semantic colors and do not infer missing data.

### Information and disclosure

Use one shared definition for pp (percentage points), distinguishing absolute differences from relative percentage changes. Add a circled information action once per relevant card or table; existing marker tooltips and comparison badges explain pp directly. Support hover, focus and touch without repeating an icon in every table row. Player Reliability and Contribution change use their semantic slate blue and gold tokens, including the outline icons, aligned values and a neutral divider. Keep the aggregate signal outcome color independent of dimension identity.

The player Performance signal card uses the same full internal content width for its heading, dimension grid and comparison-scope section. Both horizontal separators align to the card's inner left and right edges at every viewport; the two dimension columns remain equal in width.

Name history uses native details/summary: history icon, title, former-name count and rotating chevron; compact desktop/full mobile width; no bottom divider. Expanded names use a neutral Current badge and muted unboxed Former labels of equal width, with stronger current-name typography and a subtle chronological guide. Reuse shared disclosure row, copy and content styles. Keep explanatory text for profiles without name changes.

## Navigation and interaction

### Header and contextual Back

Use a 64px graphite header with compact kingdom mark, single-line alliance name on wider screens, flat icon-and-text navigation on desktop and a persistent player search. The hamburger menu appears through 900px, with 44px controls, icon-and-text entries, Escape and outside-click dismissal. Use one neutral selected surface with visible focus and aria-current. On mobile show the mark, flexible search and menu; do not introduce a second header row. Primary destinations have no Back action. Details show one quiet, left-aligned text action above the title, with arrow icon, actual previous internal destination label, 44px minimum height and visible focus. Direct links use the respective parent as fallback. Browser history and in-app Back preserve working context; avoid inferring history direction from repeated route names alone. No analytical changes.

### In-page navigation

Pages with at least two major analytical destinations use a shared sticky navigation region immediately below the page heading. Destinations follow document order; omit the region when fewer than two meaningful sections exist. Show destinations only, without a visible On this page label that could be mistaken for an action; retain the navigation region's accessible name. The navigation uses the full content-grid width with no extra inline padding: its first destination aligns with the page heading and card edge at the start of the scroll range. Flat neutral section buttons with a single thin active underline (no competing strip baseline) and aria-current="location" track the current section during scrolling or jumping; they are not filters. The strip stays below the primary header, with one horizontally scrollable row on narrow screens, 44px touch targets, automatic horizontal reveal of the active section without stealing focus, and visible keyboard focus. A section action focuses its actual heading, named region or native disclosure summary and computes clearance for both sticky layers without changing the SPA hash, browser history, filters, sorting, period or pagination. Disclosure destinations remain collapsed until explicitly activated. A transient focus marker is cleared on blur. Regression tests exercise every destination, sticky geometry, scroll-aware selection, unchanged state, disclosure activation and period rerendering.

### Accessible interaction and global search

Use the global combobox/listbox pattern with a live result count, visible keyboard selection, current identity and matched former name, direct profile navigation and full directory fallback. No search popup steals keyboard focus. Close on Escape, Tab, blur or outside interaction. Keep the 44px search input and generous result rows, and constrain the popup to the viewport. Provide skip navigation, meaningful invalid-link recovery, visible focus and sticky-header scroll margins. Preserve route context on actual Back/Forward traversal. Use distinguishable check/cross shapes and accessible requirement-status text in full tables, explicit text in compact tables, and full-opacity stable/unavailable signal markers. Keep semantic series colors; use a darker selected tile with a clear border instead of lowering text contrast. Tooltips support hover entry, keyboard focus, touch and Escape dismissal, and respect viewport bounds. Honor reduced-motion preferences. WCAG 2.2 AA remains a verification target, not a claim of full conformance.

The Performance attention centre and Events Performance overview use the same selected-state treatment: a neutral recessed surface and light outline for `aria-pressed=true`, a distinct hover state for unselected controls, and a visible keyboard focus indicator. Selection never changes the semantic outcome colors or the Reliability and Contribution signature colors. The attention centre selects one action group; the overview selects one historical metric per dimension independently.

Fresh navigation, including a search result for a previously visited player, focuses the destination heading and starts at the top. Only actual Back/Forward history traversal restores the saved scroll position and focuses the main landmark. Route filters, sort and pagination state remain available; deferred scroll restoration is guarded against newer navigations. Keyboard-triggered heading focus remains visible.


Native event disclosure summaries contain H2 markup and retain their visible text, keyboard behavior and collapsed initial state. Avoid adding separate visual headings for the same disclosure. Native browser/screen-reader interpretation must still be verified.

Use native primary hash links, one aria-current="page", and standard browser modifier-click behavior. In-page controls continue to use aria-current="location" and independent state. Show subtle left/right chevrons only if more sections are hidden in that direction. Position the 12px cues outside the scroll region, in the existing page gutters; do not reserve invisible cue width, indent the content or mask text/focus rings. Ordinary loads must not auto-focus the headline; programmatic and pointer route focus is quiet, keyboard route focus and skip-to-content remain visible. Protect ordinary keyboard traversal from sticky-layer occlusion. Preserve the existing single underline and 44px targets.

## Analytical charts and listings

### Chart typography and table continuity

Normalize radar and axis labels to a target of 11 CSS pixels through SVG scale compensation (axis text capped at 25 viewBox units), retaining all six radar labels, semantic icons, values and missing-data behavior. Narrow player charts show first/middle/last event labels while retaining all recorded points and tooltips. Historical charts retain their full event scope independently of assessment period. Measure icon placement against the rendered text rather than assuming a character width. Give Dashboard Top 10 and Events history the same named keyboard-scrollable regions as other listings, with a readable sticky identity column at widths up to 900px. Do not force the Events history wider than necessary; show the scroll hint only when actual horizontal overflow exists. Keep the active sort state visible and available via aria-sort; restore a saved sort explicitly rather than toggling it. Preserve Events history's horizontal position when rerendering sorted rows. No changes to data or analytical formulas.

### Event results and shared listings

Use the eventResultsTable renderer for event details. The toolbar combines player search, clear filters and live matching count; the existing segmented requirement control remains in the header. Pagination uses 25 rows, numbered controls and previous/next actions with accessible names and current-page state. Sort before pagination and retain actual event ranks. Keep horizontal scrolling inside the table region; at widths up to 900px the player column is sticky, with an opaque surface and wrapping names. Show a scroll hint on compact screens. Empty results show a recovery hint rather than fabricated rows.

#### Directory and signal matrix listings

Reuse listingSearch, listingFooter, listingPageInfo and listingPagination for Players and Signals. Keep search, reset, matching counts and page ranges consistent with event results. Clear filters restores each listing's default filter scope but preserves sort and, for Players, the assessment period. Make the player column sticky on compact screens, with an opaque background and wrapping names. Preserve grouped signal headers, marker interactions, classification filters and semantic colors. Use the existing accessible scroll regions and pagination labels.

### Mobile-first analytical listings

At ≤680px, default to the compact view of the existing table: expose identity and the primary analytical value within the visible width, with classification, exceptions or requirement status as supporting text where appropriate. Full table / Compact view is a clearly labelled, keyboard-accessible control; the choice persists per route and listing during the page session. Do not fork data, row ordering, search, filters or pagination. Full mode retains all columns, sorting, sticky identity and conditional overflow hints. Tablets default to full tables with an optional compact view at widths up to 900px; desktop retains full tables. The shared in-page section actions focus the destination and account for the sticky header without changing the route.

The Signals summary card (four KPIs and assessment coverage) and performance signal matrix form a shared vertical stack using the standard 16px spacing token. At widths up to 900px, table view uses a two-choice segmented control with persistent Compact and Full table labels, `aria-pressed` selection, and a concise explanation of visible columns. The full view displays its horizontal-scroll hint only when overflow exists. Selecting the already-active view is idempotent. Switching views preserves the actual table, rows, order, filters, pagination and saved route mode. Active sort headers use font weight and the direction arrow, without a filled background or shadow, and retain accessible sort state. The browser suite verifies card spacing, selection semantics and transparent sorted headers, and captures both compact and full states for visual inspection.

### Rank typography and distributions

Use neutral, unboxed tabular numbers for ranks in listings, preserving actual ranks and sorting; avoid treating each number as a badge. Achievement tier marks and alliance placement badges remain distinct components. Align the Players classification table and assessment coverage to the containing card's content edges; preserve clickable row hover, active borders and keyboard focus. Requirement attainment distributions use the same neutral fill for measured bands, a subtle 100% threshold divider and a hatched unavailable band on both Events overview and detail. Green/red remain meaningful for requirement status or directional changes, not descriptive magnitude bands.

## Page-specific standards

### Dashboard

The Dashboard leads with a latest-event spotlight: large reported points with a compact zero-based five-event requirement-attainment lollipop context (88px plot track, continuous baseline, compact month/year labels, one-third / two-thirds desktop KPI/chart proportions, aligned with the three supporting KPI columns, marker-attached values, 24px reserved value-label zone, 12px heading gap, balanced padding, no redundant baseline/highlight caption; retain accessible context). Lollipops emphasize discrete event-level mean requirement attainment (uncapped, valid point entries and positive event minimum); mark the neutral dashed 100% threshold with a visible key, and retain missing observations. Pair the compact chart with the large number and three subordinate KPIs (placement, requirement met, quest completion), then Performance pulse and Player performance. Use explicit latest-event context and direct links instead of duplicating the historical chart. The event name is a linked H3 and the trend a figure/figcaption. The pulse uses the shared `recordedKpi` pattern and fixed recent signal scope. Keep the player assessment period independent.

The Alliance points and Recent requirement attainment labels share the same top-aligned 28px row and matching 14px neutral label typography and weight. Keep the large value prominent and the information icon beside the chart heading. At widths up to 370px supporting KPI labels wrap within columns rather than collide. All three Dashboard section headings share the same 44px navigation action, neutral supporting text and outline chevron; label each action by destination (Events, Signals, Players). Player performance has a separate labelled Assessment period row with a subtle lower divider. This control governs both leaders and ranking, not the Performance pulse. Omit the redundant eligible-player count and duplicate footer links. The chart's information tooltip explains the average relative to the minimum, valid zero-point entries, exclusions and distinction from Requirement met.

### Events and event details

Use one canonical Events overview/detail; preserve legacy redirects, shared event data, independent analytical controls and direct history access. The overview orders Recorded results, Alliance development, Performance overview, Contribution distribution and Event history. Alliance development uses neutral segmented controls and a white chronological series. Show the latest result, immediately preceding event comparison and all-time best. Label Points change or Placement change, name the preceding event as reference and use Up/Down N places or Unchanged. Placement reverses the numerical axis so rank 1 is highest; missing observations remain gaps. Positive/negative colors describe outcomes rather than metric identity. Six descriptive metric tiles in Reliability and Contribution independently select one history chart per dimension; do not normalize into player scores. Use neutral selected surfaces and semantic dimension colors, independent period/event/measure controls, and direct event history access. Contribution profile gives four KPIs and method help; attainment distribution uses shared ten-segment bars with neutral measured bands and hatched unavailable bands. Event detail presents recorded results with reward in heading, six descriptive KPIs, collapsed Additional event analysis, player results and collapsed data-quality/methodology. Preserve data scope, valid-row qualifications and exact table values.

### Players and player profiles

Place period-specific assessment first, then independent performance development, then all-time Recorded results and the complete event history. The Performance overview owns the selected period and count; the radar card uses a subordinate heading without a redundant metric heading. Retain the original radar-first assessment composition: radar left, vertically centered findings right, radar first on compact screens (through 760px), with the original flat findings treatment and semantic icons. Use the shared chronological line-chart styling for player requirement attainment history, with zero-based percentage ticks, all eligible markers, first/middle/last event labels, and original exact-value tooltips. Do not invent missing observations. Keep the existing three-score layout and default assessment period. The development card exposes the already calculated Reliability and Contribution change values in dimension colors, not additional performance scores or classifications; show the exact comparison scope and missing-data explanation. Use balanced development cards on desktop and a single column through 900px. The complete event history remains sortable, newest first by default, with no unnecessary pagination. On compact screens the event column is sticky, at least 144px wide, and the scroll region is keyboard-accessible. No calculation or eligibility changes.

Align classification distribution, coverage and table headings to the containing card's gutters. Clickable category rows retain neutral hover, active borders and keyboard focus. Group assessment period, distribution and directory under the same labelled section. Use Event history consistently for headings and shortcuts.

### Signals

Show the comparison scope first, then the Performance attention centre, the comparable aggregate overview and the detailed six-metric matrix. Use neutral action-group surfaces with existing semantic count/icon colors. Show the four groups in a two-column grid above 680px and a single column on mobile; retain the priority-first order, selected state, coverage and existing player lists. Present short action cues on group controls and full suggested actions above the selected list. Keep the attention list horizontally scrollable with a sticky player column on compact screens (minimum width 132px to prevent character-by-character wrapping). Offer the Signal matrix destination in the shared On this page navigation; it focuses the heading without modifying the route or filters. Preserve all thresholds and interpretation guidance in the native expandable matrix explanation; keep marker interaction instructions visible. The assessment and scoring model are unchanged.

Present the comparison period as quiet unboxed contextual metadata between page navigation and the first analytical section. Use supporting-text size, neutral labels, modest emphasis on latest event and explicit baseline event names; stack on narrow widths.

Dashboard Performance pulse and Signals Performance change overview share `performanceSignalSummary()`, including the comparison scope, four identical KPIs and threshold labels, outcome colors, and assessment coverage within a single card. One divider separates the KPI strip and coverage; the summary and matrix retain their 16px gap. Page-specific coverage explanations preserve the independent Dashboard assessment period and Signals baseline eligibility context. Comparison links share the neutral interaction color and keyboard heading focus fits the text rather than spanning the full page.

### Compare

Keep Compare a single dedicated route with two modes (Players / Events), plus contextual detail-page entry links; do not duplicate comparison modules inside detail pages. The comparison setup owns one searchable combobox per slot, adjacent A/B and optional B/C swap controls and copy link (outline chain icon before the visible label). Click the field to browse; typing directly filters current and former names using the existing global search matching. Options exclude all other chosen IDs, include a clear action for a populated slot, and support pointer selection, Arrow keys, Enter, Escape, Tab and outside dismissal. Restore the committed name after cancellation, and never require a separate native select. Use Player A/B/C or Event A/B/C consistently across the selection, summaries and tables; explain player delta direction as A minus B or A minus C, and event headline/metric differences as B or C minus reference A. The URL is the durable selection state. Use the existing segmented controls, semantic headings, sticky section actions, keyboard focus and compact table scrolling. A uses the theme's primary foreground, B comparison-specific violet (#B79AD8), optional C muted turquoise (#70C4BF); Reliability slate blue and Contribution gold identify metric groups, not subjects. A single overlaid radar uses the same six axes, full metric names, icons and direct values as the player profile; display all exact scores in subject colors at each axis with keyboard/touch/hover tooltips and an explicit named legend. Primary-foreground solid paths and filled dots distinguish selected from dashed violet paths and outlined violet squares (visible even at equal values); missing vertices are not imputed. No player metric bar view or duplicate metric table. Combine the linked subject names (serving as the filled-circle/outlined-square legend), full existing classification labels and tooltip, Overall score and eligible-event count directly above the radar in one Metric comparison card. Separate the two columns with a neutral divider; show the Overall score difference inline for two subjects or neutral highest-minus-lowest spread for three rated subjects, rather than in a separate card. Remove the standalone player Performance overview and its aggregate dimension score tiles. Place a single circled methodology information control beside the Metric comparison heading using the existing delegated accessible tooltip pattern. Explain normalization, equal weighting, matched benchmarks, eligibility, shared period and series identity without duplicating per-axis details. Position the shared period toggle beside Metric comparison; stack the control beneath the heading on narrow screens. Keep two subject summaries side by side, with wrapping names and classification labels; three subjects use three columns on wider screens and compact rows on mobile. Recorded results remain all-time. The older shared purple reference-line token remains unchanged outside Compare. Descriptive event metrics retain their native units; neutral paired distributions preserve the 100% threshold and unavailable band. Outcome colors apply to meaningful directional changes, not concentration or coverage. Keep the two subject cards side by side where legible and selector controls stacked on narrow screens. All five navigation links include existing outline icons plus text; reduce header chrome at constrained desktop widths to preserve search and prevent overflow.

Two subjects remain the default and fully functional. Add another player/event exposes a removable third selector. An empty third slot never blocks two-subject results; selectors exclude IDs already used by another subject. C uses a distinct turquoise token, dotted radar path and outlined diamond, independent of semantic Reliability, Contribution and outcomes. Three-player summaries double as the legend and expose explicit show/hide controls, with at least one series visible; hiding a series removes its geometry, axis values, separators and corresponding tooltip/accessible chart details. Preserve metric names, subject summaries, overall spread and recorded results; use an eye icon for Shown and crossed-eye for Hidden. B uses an outlined square in the chart and legend. Visibility is temporary and resets when the assessment re-renders. Exact percentages share an explicit 0–100% chart caption, with full units in tooltips. On mobile, use compact rows for three player summaries, not three standalone cards. Event comparison uses one shared outcome surface with reference-relative differences beneath each subject value and all six native-unit metrics grouped into Reliability and Contribution. The grouped seven-band distribution is inside the closed-by-default Additional event analysis disclosure. Keep scrolling contained at narrow widths. Zero shares and unavailable shares have distinct encodings. Retain the existing two-subject player radar and tables when C is absent; the event distribution renderer is shared. URL state stores all selected IDs and optional open slot, but not temporary visibility; swap exchanges adjacent A/B or B/C, with slot colors unchanged.

Event comparison prioritizes one combined outcome/performance card. Align linked event identity, reported points and placement in centered subject columns on wide screens; use compact left-identity/right-value rows on narrow screens. Share headline value size, weight and line-height with player comparison, including the 26px three-subject mobile value. Allow long reported counts to wrap rather than overflow. A is the reference; B/C point differences appear directly below points, with exact absolute values in tooltips; placement differences use higher/lower wording. Show all six established native-unit metrics under Reliability and Contribution, with exact values and 4px ten-segment bars, slot markers and independent shared scales. Use 0–100% for rate metrics, at least 0–150% for average attainment with 50-point expansions, and rounded native-unit maxima for points and efficiency. Unavailable observations show a dash and no bar. Two dimension columns on wide screens stack on narrower screens. Additional event analysis retains distribution, metadata, concentration and data quality, without duplicate metric values or table. Preserve open disclosure during updates and 8px divider insets. No normalized composite event score.

## Identity and sharing

### App identity

Use the fixed inverted gold #E8C66D field and blue-slate #34465B monogram for browser favicons and app icons. Browser favicon SVG and 32px PNG retain a 20% corner radius with transparent exterior corners. App SVG and 180/192/512 PNGs retain an opaque square field for native operating-system masking. All vector and raster assets share the 3662 path geometry and stronger 6.8-unit rounded stroke. The website monogram uses adaptive Contribution gold and transparent glyph cut-outs in a rounded 38px header tile without a separate perimeter. Keep the accessible Dashboard link. Manifest opens Dashboard; offline functionality is not provided.


### Social previews and copy links

Use the approved branded analytical-preview direction: 1200×630 PNG, blue-slate #222E3D on dark canvas, blue-slate 3662 monogram on a rounded gold field, concise title and explanatory subtitle, restrained page-specific outline illustration. For Compare use white circle, violet square and turquoise diamond as abstract slot markers, not fabricated data. Avoid cached scores and dense radar screenshots in the initial static preview. Actual player/event identity belongs in crawler-readable Open Graph titles, not a generic Dashboard title. Preview metadata is generated from the same data.js snapshot as the deployed site. The preview title and original URL should lead to the intended page; comparison share paths distinguish mode, with query parameters preserving subject IDs, period/measure and optional third slot.

Place the neutral chain-icon Copy page link action in each regular page header, grouping it with Compare player/event on detail pages. Preserve the existing Copy comparison link action within the comparison selection. Provide accessible copied status and selectable link fallback on clipboard denial. Do not change internal hash routing, focus/back behavior, analytical models or data. Plain copied address-bar hashes only receive the generic root preview. Phase 2 may introduce subject-specific metadata and preview images on a separately hosted service; require safe input validation and real Discord verification before activation.


## Responsive and quality requirements

Dashboard leaders retain three equal columns above 680px and stack below that breakpoint. At widths up to 480px, event performance metrics become readable horizontal rows with a label and note on the left and the full numeric value on the right; integrated metric rows remain selectable chart controls. Player profile scores retain three columns with improved label and value sizing.

Review desktop 1440×900, tablet 768×1024, mobile 390×844; capture expanded global search as well as default states, and verify no unintended document overflow, clear focus, meaningful labels, keyboard and touch interactions. Use Validate website CI screenshots and reports to review changes before merge. Keep analytical calculations unchanged in visual-only PRs. Record unverified behavior and update documentation with each functional or visual change.

Test extended widths 320, 680, 900, 901, 1024 and 1920px in addition to the three standard viewports. Check document/header reflow, one visible H1, named scroll regions, independent table mode and sort states, reduced motion and principal opaque text/surface contrast pairs. Inspect summary geometry, metric and coverage parity, screenshot states and the matrix gap. These are targeted checks rather than full WCAG certification.

Preserve full Chromium regression and focused Firefox desktop/WebKit mobile-emulation coverage. Confirmed axe violations and prohibited-ARIA-attribute checks are blocking; other incomplete findings require manual review. Preserve native button semantics for help-enabled badges and named group roles. Runtime measurements are local lab baselines, not field Core Web Vitals. See [README](README.md#automated-website-validation) for test procedures and [AUDIT](AUDIT.md) for dated evidence, manual review gaps and decisions.

## Maintenance

Update affected standards in place and use semantic tokens consistently. Follow the [documentation maintenance guidelines](README.md#documentation-maintenance); record implementation history in AUDIT, not here. Keep formulas in METHODOLOGY.

## Control scope and terminology

The visual placement of a control must reflect its functional scope. Page-wide controls belong at page level, section-wide controls before all affected modules, and module-specific controls in their own module. Navigation actions and analytical controls remain visually distinct. Use Player / Players for participants throughout interface copy, accessible names, chart labels, metadata and current documentation. Reserve Governor for explicit official in-game labels or identifiers; do not rename internal identifiers or workbook schema merely for editorial consistency. Use Event, Quest, Minimum requirement, Assessment period, Overall score, Reliability, Contribution, Classification and Performance signals consistently. Historical audit entries retain the terminology used at the time.

Comparison slot markers use one global shape contract in both modes and appearances: A is a filled circle, B an outlined square, and C an outlined diamond. Apply it to subject summaries, metric row labels and distribution legends as well as radar markers; data bars remain filled quantitative marks, not slot icons. Use the same slot graphic tokens for outlines and chart marks.

Event comparison spacing: retain 4px analytical bars and 8px inset divider system; use 8px identity/value gaps, 12px outcome grouping and metric row column gaps, 16px metric separation and heading clearance, and 24px dimension/evidence-section separation. Additional event analysis is one continuous disclosure surface with four ordered evidence sections (distribution, contribution profile, recorded results, data quality). Do not nest cards. All evidence tables use a shared fixed grid (40% label, remaining width equally divided among subjects), matching heading and cell padding, right-aligned native values, slot markers and consistent border/radius. Use contained horizontal scrolling where necessary. Numeric B/C tooltips use subject minus reference A; do not introduce a separate difference column for two subjects.
