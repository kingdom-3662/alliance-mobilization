# Design system · Alliance Mobilization

This document owns current visual, interaction, responsive and accessibility standards. Functionality and operating procedures belong in README; calculation definitions in METHODOLOGY; dated decisions and validation evidence in AUDIT. Apply standards incrementally and verify the actual implementation; do not treat this reference as a claim of full migration or compliance.

**Documentation:** [README](README.md) · [Design system](DESIGN.md) · [Calculation methodology](METHODOLOGY.md) · [Audit and improvement record](AUDIT.md)

## Global footer

Approved legal extension (pending release): a quiet second row separated by one neutral divider, with “Built for our community.” and direct Legal notice / Privacy policy links on every route. Stack at mobile width, preserve matching main gutters, minimum 44px link targets, focus outlines and both appearances. Standalone legal pages retain shared branding, readable typography, five locale sections selected automatically by the shared locale engine and navigation back to Dashboard. No banner or external consent platform by default; only use consent management where actually required following privacy review.

Use the approved compact brand-and-data footer: the existing adaptive gold shield, neutral Kingdom 3662 identity and Alliance Mobilization subtitle; a neutral database icon and Latest recorded event label/value sourced from the workbook's latest-event metadata. Do not describe the event period as a deployment timestamp or expose a technical filename in the primary footer. Align the inner content to the main page's 24px desktop / 14px mobile gutters; stack left-aligned groups at 600px and below. Retain the neutral page background, single top divider and existing spacing/icon tokens. No additional navigation, status colors or card background. Dashboard introductory metadata describes the number of recorded events and the first-to-last recorded event names, using the existing calendar glyph and neutral support text; a single event is listed once. Latest event retains its detailed analytical module. All values are dynamically derived from the recorded data, and the range does not imply uninterrupted monthly coverage.

## Internationalization

English is the reference locale; supported interface locales are en, de, es, fr and pl. Use local translation catalogs and the shared uiText renderer (escape output when interpolating HTML); translate presentation strings, never data identifiers or calculation categories. Native language labels in a globe disclosure next to appearance; keyboard focus, 44px targets, same neutral tokens. Browser language is the initial default with English fallback. An explicitly requested remembered language uses am-language; no new persistent preference by default. Reset to device language clears it. Legal and application pages share the locale engine; cross-document links carry a temporary language parameter when necessary. Unavailable legal translations must have an explicit language fallback notice. The first rollout is intentionally partial: show a localized in-progress notice for non-English until full coverage, human terminology review and accessibility verification are complete. Keep routes and source event names stable; localize dates and numeric presentation only when raw sorting/analytics remain correct. Add catalog parity and responsive regression tests for new translations. No external translation requests.

## Appearance

Approved December 12, 2026: soft graphite in both appearances; S3-A shield version B and contextual color Option G. The header uses the single canonical even-odd shield path in `icons/logo.svg`: gold silhouette, genuinely transparent geometric lambda, no outer tile, gradient or serif. Gold adapts from #E8C66D (dark) to #B18410 (light); forced colors use CanvasText. Fixed favicon, app and share assets use gold #E8C66D on graphite #303945 with the same cut-out geometry. Preserve the accessible Dashboard link and 38px header geometry.

Dark canvas #191E24, panel #252C34, recessed #20262E, raised/selected #303945, border #3B4551, primary #F0F3F6, secondary #ADB7C2. Light canvas #F1F3F5, panel #FFFFFF, recessed #F3F5F7, raised #ECF0F3, selected #E6EAEE, border #DCE1E6, primary #49525C, secondary #5D6772. Preserve layout, native color-scheme and Automatic/Light/Dark persistence. Existing outcome colors are unchanged. Keep both appearances equivalent in function and geometry. No conformance claim from palette checks alone.

### Color philosophy and graphical encoding (authoritative target)

Cool graphite refinement: consistent blue-undertone neutral surfaces (light canvas #F1F3F5, white panel, recessed #F3F5F7; dark canvas #191E24, panel #252C34, recessed #20262E). Light secondary #5D6772 rather than candidate #606B76 preserves contrast headroom. Gold identifies Overall score bars and focal graphical observations; steel blue identifies supporting event metric bars, Players/Signals coverage and both entry-share and points-share distributions. Unavailable bands remain neutral and hatched. Reuse 4px ten-segment bars; reference markers neutral. Event percentage scales are 0–100 except attainment (minimum 150%, rounded upward in 50-point increments as needed, explicit 100% reference). Average points and pooled quest efficiency use highest valid individual result in the corresponding existing event population as scale maximum; no positive denominator means unavailable graphic. These within-event scales are not comparable across events. Overall values retain right alignment, numerical sorting and existing table width; bars hidden at compact widths. No scoring formula changes. Full CI and manual review pending.

Neutral by default; color requires a purpose. Typography, spacing, position and weight establish hierarchy. A chromatic mark must communicate brand identity, deliberate focus/selection, differentiation of independent data, supporting quantitative information, or semantic outcome. Use the minimum effective amount: a colored marker need not color its adjacent label, value, border and surface. The same series retains its identity in linked charts, legends, tooltips, tables and interaction states (including hidden/reshown series). Shapes, labels, position and explicit values must make meaning independent of hue. Never imply good performance merely by gold or infer an outcome from magnitude alone.

| Role / hue | Dark mark | Light mark | Purpose |
| --- | --- | --- | --- |
| Gold | #E8C66D | #B18410 | Brand and focal data; categorical series only where justified |
| Steel blue | #8BAED3 | #628FBC | Independent series, secondary emphasis |
| Purple | #B79AD8 | #9F7BC2 | Independent series |
| Teal/cyan | #64CCE3 | #0099B1 | Independent series; never substitute for semantic green |

These graphical variants are intended for opaque panel/canvas surfaces. Use separately contrast-safe text/selected/recessed/track variants rather than assuming these colors work everywhere. Normal text ≥4.5:1; large text and essential graphics ≥3:1. White-surface text accents #966E10, #5178A0, #8668A7, #007F96; darker light-mode text variants #876318, #486B8E, #785D96, #006E83 for other applicable surfaces, verified per actual pair. Existing semantic red/green stay independent. Missing, stable and unavailable are explicit neutral states.

| Visualization / interface | Default | Justified exception |
| --- | --- | --- |
| Navigation, controls | Neutral labels, icons and selected surfaces (Option E) | Gold only if a particular selection elsewhere genuinely benefits from emphasis; independent visible keyboard focus |
| KPI values, headings, ordinary icons | Neutral | Explicit outcome labels only |
| Single-series chronological chart | Steel-blue historical data | Semantic latest endpoint with directional icon; neutral structure and references |
| Historical development | Steel-blue traces and historical markers; neutral axes, labels, grid and thresholds | Latest available endpoint indicates improvement, decline or unchanged development; non-comparable stays steel blue |
| Progress bars | Steel blue for supporting quantitative measures, including measured frequency bands | Gold principal result; independent series only when differentiation adds meaning |
| Individual radar | Single gold trace, neutral axes/labels/values | Grouping by labels and position, not permanent metric hues |
| Equal-weight comparisons | Steel blue, purple, teal with established A circle/B square/C diamond | Gold for explicitly focal subject; maintain stable slot/subject encoding while hidden |
| Multiple independent series | Distinct categorical colors, shapes/line styles and direct labels | Neutral benchmark/reference instead of another categorical color |
| Distribution | Steel blue for measured single-population bands; neutral hatching for unavailable data | Independent subject colors for comparisons; semantic outcomes only when explicitly represented |
| Benchmark/threshold | Neutral dashed line and key | No arbitrary accent |
| Performance changes | Existing semantic red/green only for meaningful outcomes | Neutral stable/unavailable, signed values and direction symbols |

Decision order: semantic outcome? use the documented outcome; brand identity? gold; independent data series? categorical palette; deliberate focus that neutral treatment cannot communicate as effectively? gold; supporting quantitative representation? use the shared steel-blue supporting mark; otherwise neutral. Selection alone does not require color. Do not assign steel blue permanently to Reliability or gold permanently to Contribution. Separate `--brand-*` fixed identity, `--accent-*` adaptive application, `--series-*` categorical marks, future focal/context chart roles, `--outcome-*` semantic status and `--ui-*` neutral hierarchy. Same HEX can represent separate roles. Document component exceptions and test both appearances, actual background pairs, focus, selection, comparison visibility, shape identity and non-color encodings.

**Approved chronological-chart refinement (combined B/C):** historical traces and markers use `--chart-support-mark`. The latest finite observation uses semantic green/up arrow for improvement, red/down arrow for decline, neutral/equal sign for unchanged at displayed precision, steel blue/no arrow when the immediately preceding observation is unavailable. Never bridge missing observations; player histories compare preceding eligible result. Lower numerical placement is improvement; other active progression measures are higher-is-better. Compare rounded displayed values (integer points/rank, one decimal for rates and efficiency), not the separate aggregate signal thresholds. Keep the connecting line steel blue. Lollipop stem, dot and value share outcome role; arrow centered above the numerical value with reserved clearance. Use contrast-safe text and independent graphical marks; keep date labels, axes and thresholds neutral, unavailable marks hidden. Existing comparison series, radars and principal Overall scores retain their roles. All measured single-population distributions use the same supporting steel-blue mark, independent of entry or points measure; unavailable bands remain neutral and hatched. No data or scoring changes.

**Migration status:** #297 establishes the foundation and identity. #298 deployed the approved Option E and Dashboard focal/context treatment. The Events migration neutralizes metric headings, values and borders and originally used neutral historical lines with a gold latest available marker; superseded by the steel-blue historical series and semantic endpoint rules. Players, profiles and Signals now use neutral category labels, values and icons; individual radar uses gold, and attainment history uses steel-blue traces with semantic latest endpoints. #301 deployed the equal-weight Compare palette. The subsequent focal refinement uses gold for reference slot A, steel blue for B and purple for C, neutral metric groups and separate contrast-safe text/mark variants; light-mode foregrounds are softened without changing surfaces or fixed branding. Legacy tokens retained for compatibility are not new color assignments. Final validation and manual visual acceptance remain open. No analytical definition, threshold, data or classification changes.

## Contents

- [Color philosophy and graphical encoding](#color-philosophy-and-graphical-encoding-authoritative-target)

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
| Background | `--bg` | `#191e24` | Deep blue-slate |
| Panel | `--panel` | `#252c34` | Blue-slate |
| Raised panel | `--panel2` | `#252A31` | Charcoal |
| Recessed analytical surface | `--surface-recessed` | `#202429` | Recessed blue-slate |
| Border | `--line` | `#3b424b` | Dark slate |
| Selected | `--ui-selected` | `#30363c` | Elevated slate |
| Primary text | `--ui-primary` | `#f1f3f4` | Off-white |
| Secondary text | `--ui-secondary` | `#adb4bc` | Cool gray |
| Interaction | `--ui-interaction` | `#B8C2D0` | Silver gray |
| Overall | `--performance-overall` | `#f1f3f4` | Off-white |
| Reliability | `--performance-reliability` | `#8BAED3` | Slate blue |
| Contribution | `--performance-contribution` | `#E8C66D` | Gold |
| Positive outcome | `--outcome-positive` | `#8AD8AF` | Mint green |
| Negative outcome | `--outcome-negative` | `#F0A0AA` | Soft red |
| Stable outcome | `--outcome-stable` | `#adb4bc` | Cool gray |
| Unavailable | `--outcome-unavailable` | `#8993A2` | Muted gray |
| Analytical reference / threshold | `--chart-reference` | `#adb4bc` (alias of secondary text) | Cool gray |
| Compare subject A | `--compare-subject-a` | `#e8c66d` | Focal gold |
| Compare subject B | `--compare-subject-b` | `#8BAED3` | Steel blue |
| Compare subject C | `--compare-subject-c` | `#B79AD8` | Purple |
| Brand foundation | `--brand-foundation` | `#303945` | Fixed icon field, graphite |
| Brand porcelain | `--brand-porcelain` | `#f1f3f4` | Porcelain foreground, not shield identity |
| Brand gold | `--brand-gold` | `#E8C66D` | Gold, invariant |
| Brand primary UI foreground | `--brand-primary` | `#E8C66D` | Theme-adaptable UI accent |

Semantic naming is mandatory for tokens, chart tones, component classes and analytical logic; descriptive color names are documentation only. Analytical thresholds use the neutral `--chart-reference`, aliased to `--ui-secondary`. Purple identifies Compare subject C in that context; reference lines are dashed and include an explicit key. Compare subject slots A/B/C retain semantic tokens. The preview generator reads literal semantic colors directly from `styles.css`. Standalone SVG/PNG brand assets and HTML/manifest theme metadata intentionally retain self-contained colors; synchronize those assets when brand or theme colors change. Every foundation palette change must review the canonical SVG mask, fixed icon fields, generated PNGs and share cards, manifest, initial and runtime browser theme metadata, and their regression checks. Component-specific neutral surface, opacity and shadow treatments do not encode analytical meaning.

Primary navigation uses the neutral selected surface, neutral primary label/icon, no shadow/underline, and aria-current. Preserve the separate keyboard-focus outline and unchanged straight in-page navigation indicator. Green/red indicate outcomes, never arbitrary metric identity. Use labels or shapes as well as color. Missing data must not be interpreted as zero. Check contrast on the actual surface, particularly subdued unavailable marks.

### Typography and spacing

Use body text at 14px and the shared heading/supporting-label scale. Use tabular numerals for comparable values; retain readable units and precision. Existing responsive numeric tokens remain in use. Page titles use 34px / 28px mobile, with tighter tracking and a 1.18 line height; section headings use 20px / 18px mobile. Supporting labels and notes remain legible on narrow event metrics. Shared spacing tokens: --space-xs 4px, --space-sm 8px, --space-md 12px, --space-lg 16px, --space-section 24px, --space-major 32px. Apply progressively; avoid changing unrelated layouts without visual review. Shared typography tokens: `--type-page` 34px / 28px, `--type-section` 20px / 18px, `--type-card` 16px, `--type-subheading` 14px, `--type-support` 12px and `--type-chart-axis` 11px. Section-heading clearance uses `--heading-gap` (16px desktop / 12px mobile), major section spacing uses `--section-gap` (32px / 24px), and table header gutters match `--card-padding` (20px / 16px). Keep compact chart labels, featured numbers, identity text and responsive exceptions purposeful; do not normalize every piece of text to one scale.

### Icon vocabulary

Use the shared signalMetricIcons registry and signalMetricIcon renderer in shared-ui.js, including optional contextual CSS class. Outline SVGs use a 24×24 viewBox, rounded stroke caps/joins, and inherit semantic color where appropriate. Compact-menu navigation icons are 17px, section headings 18px, card headings 16px, disclosure icons 20px; target stroke is 1.75. Decorative icons are hidden from assistive technology; text or accessible names identify actions.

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

Retain specialized metric and classification symbols. Do not repurpose Overall (gauge), Reliability (target), Contribution (bars), or any of the six metric icons for unrelated KPI identities. Restrained Option A: use 18px outline icons (16px on compact screens) beside values in Dashboard Performance pulse, Signals summary, Events Alliance development and individual Performance signal only. Assessed players use assessedPlayers (person/check), latest result uses latestResult (clock), all-time best uses bestRecord (medal). Outcome icons outcomeUp, outcomeStable, outcomeDown use the same arrow/equal/arrow shapes as the signal matrix, inherit the existing value color and direction threshold, and are omitted for unavailable KPI values. Reuse the same symbol only for the same meaning. Preserve visible labels, accessible text, neutral contextual icons and semantic outcome colors. Do not add icons to every KPI. Use section icons to support navigation and recognition, not replace text.

## Shared components

Full-width disclosure headings use explicit 20px icon and chevron columns around a flexible text column; compact name-history disclosures retain their content-width layout. Verify chevron alignment without an active rotation transition, retaining the established 3px tolerance.

- Section headings: reuse semantic-heading with shared icon and text; supporting descriptions remain secondary.
- Canvas: html and body both use the solid background token, with dark native controls. Do not use fixed background gradients; full-page screenshots must be visually checked below the fold.
- Cards: distinguish standard content, interactive links/selectors, and expandable supplementary content. Standard cards use a solid panel surface, neutral border, 12px radius and no decorative shadow. Recessed event dimension groups use neutral borders and retain semantic color in headings, values and charts. Existing selected and record treatments remain opt-in. Shared card padding is 20px desktop / 16px mobile for migrated components; major section spacing is 32px / 24px mobile.
- Disclosures: native details/summary, icon, title, optional description, rotating chevron and 44px minimum target (48px on mobile). Keep existing disclosure state and content.
- Information: reuse profile-signals-info and the existing tooltip mechanism. Do not rely on hover alone; preserve focus/touch behavior.
- Segmented controls: shared graphite track, selected segment, aria-pressed, predictable independent assessment periods.
- Tables: readable numeric alignment, stable sorting/filtering, clear result counts, contained horizontal scrolling. Use sticky identity columns on compact screens where implemented, accessible scroll regions, and scroll hints when needed. Do not force a fitted table to overflow.
- Charts: chronological lines, distribution bars, consistent marker/axis treatment; no interpolation of missing observations. Explicit units, period and reference for deltas. Use neutral reference thresholds; purple identifies Compare subject C in that context.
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

### Visualization accessibility

Preserve graphical accents independently of text foregrounds. In forced-color mode use system CanvasText, GrayText and Highlight for radar and control cues; preserve differentiated series shapes and dash patterns. Keep system appearance and reduced-motion behavior; test actual high-contrast devices separately. Line and lollipop points retain their series-colored hover/touch halo; keyboard focus instead uses a full-opacity, non-scaling 2px interaction-color ring. Radar axis labels underline on keyboard focus, including unavailable scores. Donut segments and legend items retain a visible 2px focus outline. Grouped event distributions use a transparent hit area behind every bar, zero and unavailable value, with a visible keyboard outline. Zero remains a short series-colored line; unavailable remains an em dash. Preserve circle/square/diamond radar identity and solid/dashed paths. Tooltip surfaces use the theme panel, border and shadow with readable 12px support text, independent of series colors. Decorative guides remain subordinate; exact values remain available via accessible names and tooltips. Verify both themes, keyboard and touch, and do not claim full accessibility from automated checks alone.

## Navigation and interaction

At very narrow viewport widths (320 CSS px), preserve the header search, appearance selector and mobile menu in one row. Share and comparison actions may wrap their labels instead of clipping; keep a 44px minimum target for these actions. Permit local horizontal scrolling for genuinely two-dimensional tables, not for the document. Test 320px reflow across all routes in addition to the established viewports. This is a layout approximation of high browser zoom; actual zoom and physical touch devices require separate review.

Native disclosure rows have two variants: compact contextual disclosures (Name history) size to content, with a 12px gap between label and chevron; full-width analytical disclosures align the chevron to the card content edge. Both retain native summary activation, minimum 44px height (48px at narrow widths), focus outline and chevron rotation. Ordinary keyboard focus is revealed below sticky layers and above the viewport bottom when the target fits; pointer focus and section jumps retain their existing handling.

### Header and contextual Back

Use a 64px graphite header with compact kingdom mark, single-line alliance name on wider screens, flat icon-and-text navigation on desktop and a persistent player search. The hamburger menu appears through 900px, with 44px controls, icon-and-text entries, Escape and outside-click dismissal. Use one neutral selected surface with visible focus and aria-current. On mobile show the mark, flexible search and menu; do not introduce a second header row. Primary destinations have no Back action. Details show one quiet, left-aligned text action above the title, with arrow icon, actual previous internal destination label, 44px minimum height and visible focus. Direct links use the respective parent as fallback. Browser history and in-app Back preserve working context; avoid inferring history direction from repeated route names alone. No analytical changes.

### In-page navigation

Pages with at least two major analytical destinations use a shared sticky navigation region immediately below the page heading. Destinations follow document order; omit the region when fewer than two meaningful sections exist. Show destinations only, without a visible On this page label that could be mistaken for an action; retain the navigation region's accessible name. The navigation uses the full content-grid width with no extra inline padding: its first destination aligns with the page heading and card edge at the start of the scroll range. Flat neutral section buttons with a single thin active underline (no competing strip baseline) and aria-current="location" track the current section during scrolling or jumping; they are not filters. The strip stays below the primary header, with one horizontally scrollable row on narrow screens, 44px touch targets, automatic horizontal reveal of the active section without stealing focus, and visible keyboard focus. A section action focuses its actual heading, named region or native disclosure summary and computes clearance for both sticky layers without changing the SPA hash, browser history, filters, sorting, period or pagination. Disclosure destinations remain collapsed until explicitly activated. A transient focus marker is cleared on blur. Regression tests exercise every destination, sticky geometry, scroll-aware selection, unchanged state, disclosure activation and period rerendering.

### Accessible interaction and global search

Use the global combobox/listbox pattern with a live result count, visible keyboard selection, current identity and matched former name, direct profile navigation and full directory fallback. No search popup steals keyboard focus. Close on Escape, Tab, blur or outside interaction. Keep the 44px search input and generous result rows, and constrain the popup to the viewport. Provide skip navigation, meaningful invalid-link recovery, visible focus and sticky-header scroll margins. Preserve route context on actual Back/Forward traversal. Use distinguishable check/cross shapes and accessible requirement-status text in full tables, explicit text in compact tables, and full-opacity stable/unavailable signal markers. Keep semantic series colors; use a darker selected tile with a clear border instead of lowering text contrast. Tooltips support hover entry, keyboard focus, touch and Escape dismissal, and respect viewport bounds. Honor reduced-motion preferences. WCAG 2.2 AA remains a verification target, not a claim of full conformance.

The Performance attention centre, Events Performance overview and Players classification filter rows share state tokens: unselected hover uses the neutral panel2 surface and hover border; selected (`aria-pressed=true`) uses the recessed surface and interaction outline, retained on hover. Keyboard focus adds a two-pixel outline with two-pixel offset independently of selection. Segmented controls retain their raised selected surface; section navigation retains its underline. Disabled listing, pagination and filter controls retain readable secondary text at full opacity on the recessed surface, with a quiet border, no elevation and no hover change. Honor reduced motion. Selection never changes the semantic outcome colors or the Reliability and Contribution signature colors. The attention centre selects one action group; the overview selects one historical metric per dimension independently.

Fresh navigation, including a search result for a previously visited player, focuses the destination heading and starts at the top. Only actual Back/Forward history traversal restores the saved scroll position and focuses the main landmark. Route filters, sort and pagination state remain available; deferred scroll restoration is guarded against newer navigations. Keyboard-triggered heading focus remains visible.


Native event disclosure summaries contain H2 markup and retain their visible text, keyboard behavior and collapsed initial state. Avoid adding separate visual headings for the same disclosure. Native browser/screen-reader interpretation must still be verified.

Use native primary hash links, one aria-current="page", and standard browser modifier-click behavior. In-page controls continue to use aria-current="location" and independent state. Show subtle left/right chevrons only if more sections are hidden in that direction. Position the 12px cues outside the scroll region, in the existing page gutters; do not reserve invisible cue width, indent the content or mask text/focus rings. Ordinary loads must not auto-focus the headline; programmatic and pointer route focus is quiet, keyboard route focus and skip-to-content remain visible. Protect ordinary keyboard traversal from sticky-layer occlusion. Preserve the existing single underline and 44px targets.

## Analytical charts and listings

### Chart typography and table continuity

Normalize radar and axis labels to a target of 11 CSS pixels through SVG scale compensation (axis text capped at 25 viewBox units), retaining all six radar labels, semantic icons, values and missing-data behavior. Narrow player charts show first/middle/last event labels while retaining all recorded points and tooltips. Historical charts retain their full event scope independently of assessment period. Use the same centered label stack on both radar types: icon, first word, second word, then exact metric value(s) with a consistent gap. For both comparison counts, stack one full percentage per visible subject, prefixed with its circle, square or diamond in the subject text color. Reserve plot clearance and scale row spacing responsively; individual profiles retain their single value. Responsive scale compensation centers each line and the 24-unit icon on the same axis. Preserve semantic label colors and subject series identities. Give Dashboard Top 10 and Events history the same named keyboard-scrollable regions as other listings, with a readable sticky identity column at widths up to 900px. Do not force the Events history wider than necessary; show the scroll hint only when actual horizontal overflow exists. Keep the active sort state visible and available via aria-sort; restore a saved sort explicitly rather than toggling it. Preserve Events history's horizontal position when rerendering sorted rows. No changes to data or analytical formulas.

### Event results and shared listings

Use the eventResultsTable renderer for event details. The toolbar combines player search, clear filters and live matching count; the existing segmented requirement control remains in the header. Pagination uses 25 rows, numbered controls and previous/next actions with accessible names and current-page state. Sort before pagination and retain actual event ranks. Keep horizontal scrolling inside the table region; at widths up to 900px the player column is sticky, with an opaque surface and wrapping names. Show a scroll hint on compact screens. Empty results show a recovery hint rather than fabricated rows.

#### Directory and signal matrix listings

Reuse listingSearch, listingFooter, listingPageInfo and listingPagination for Players and Signals. Keep search, reset, matching counts and page ranges consistent with event results. Clear filters restores each listing's default filter scope but preserves sort and, for Players, the assessment period. Make the player column sticky on compact screens, with an opaque background and wrapping names. Preserve grouped signal headers, marker interactions, classification filters and semantic colors. Use the existing accessible scroll regions and pagination labels.

### Mobile-first analytical listings

At ≤680px, default to the compact view of the existing table: expose identity and the primary analytical value within the visible width, with classification, exceptions or requirement status as supporting text where appropriate. Full table / Compact view is a clearly labelled, keyboard-accessible control; the choice persists per route and listing during the page session. Do not fork data, row ordering, search, filters or pagination. Full mode retains all columns, sorting, sticky identity and conditional overflow hints. Tablets default to full tables with an optional compact view at widths up to 900px; desktop retains full tables. The shared in-page section actions focus the destination and account for the sticky header without changing the route.

The Signals summary card (four KPIs and assessment coverage) and performance signal matrix form a shared vertical stack using the standard 16px spacing token. At widths up to 900px, table view uses a two-choice segmented control with persistent Compact and Full table labels, `aria-pressed` selection, and a concise explanation of visible columns. The full view displays its horizontal-scroll hint only when overflow exists. Selecting the already-active view is idempotent. Switching views preserves the actual table, rows, order, filters, pagination and saved route mode. Active sort headers use font weight and the direction arrow, without a filled background or shadow, and retain accessible sort state. The browser suite verifies card spacing, selection semantics and transparent sorted headers, and captures both compact and full states for visual inspection.

### Rank typography and distributions

Use neutral, unboxed tabular numbers for ranks in listings, preserving actual ranks and sorting; avoid treating each number as a badge. Achievement tier marks and alliance placement badges remain distinct components. Align the Players classification table and assessment coverage to the containing card's content edges; preserve clickable row hover, active borders and keyboard focus. Requirement attainment distributions use the shared steel-blue fill for measured bands in both Entries and Points modes, a subtle 100% threshold divider and a hatched unavailable band on both Events overview and detail. Green/red remain meaningful for requirement status or directional changes, not descriptive magnitude bands.

## Page-specific standards

### Dashboard

Contextual color: neutral leader labels, icons, values and ranking columns; gold Overall leader bar remains the focal cue; latest attainment lollipop uses semantic development. Reliability/Contribution bars and older observation marks use the shared supporting steel blue. The latest available numerical label uses adaptive contrast-safe outcome color and remains bolder; historical numerical values use contrast-safe steel blue, event/date labels remain neutral; reference and outcome encodings stay unchanged. Preserve all chart dimensions, explicit labels, ranking and scoring. Verify actual mark/track and mark/panel contrast (≥3:1), label/value hierarchy, and both-theme neutral navigation on desktop/mobile.

The Dashboard leads with a latest-event spotlight: large reported points with a compact zero-based five-event requirement-attainment lollipop context (88px plot track, continuous baseline, compact month/year labels, one-third / two-thirds desktop KPI/chart proportions, aligned with the three supporting KPI columns, marker-attached values, 44px reserved direction-icon and value-label zone, 12px heading gap, balanced padding, no redundant baseline/highlight caption; retain accessible context). Lollipops emphasize discrete event-level mean requirement attainment (uncapped, valid point entries and positive event minimum); mark the neutral dashed 100% threshold with a visible key, and retain missing observations. Pair the compact chart with the large number and three subordinate KPIs (placement, requirement met, quest completion), then Performance pulse and Player performance. Use explicit latest-event context and direct links instead of duplicating the historical chart. The event name is a linked H3 and the trend a figure/figcaption. The pulse uses the shared `recordedKpi` pattern and fixed recent signal scope. Keep the player assessment period independent.

The Alliance points and Recent requirement attainment labels share the same top-aligned 28px row and matching 14px neutral label typography and weight. Keep the large value prominent and the information icon beside the chart heading. At widths up to 370px supporting KPI labels wrap within columns rather than collide. All three Dashboard section headings share the same 44px navigation action, neutral supporting text and outline chevron; label each action by destination (Events, Signals, Players). Player performance has a separate labelled Assessment period row with a subtle lower divider. This control governs both leaders and ranking, not the Performance pulse. Omit the redundant eligible-player count and duplicate footer links. The chart's information tooltip explains the average relative to the minimum, valid zero-point entries, exclusions and distinction from Requirement met.

### Events and event details

Use one canonical Events overview/detail; preserve legacy redirects, shared event data, independent analytical controls and direct history access. The overview orders Recorded results, Alliance development, Performance overview, Contribution distribution and Event history. Alliance development uses neutral segmented controls and a steel-blue chronological series with a semantic latest available marker and directional icon. Show the latest result, immediately preceding event comparison and all-time best. Label Points change or Placement change, name the preceding event as reference and use Up/Down N places or Unchanged. Placement reverses the numerical axis so rank 1 is highest; missing observations remain gaps. Positive/negative colors describe outcomes rather than metric identity. Six descriptive metric tiles in Reliability and Contribution independently select one history chart per dimension; do not normalize into player scores. Use neutral selected surfaces, headings and metric values, steel-blue historical lines and semantic latest available markers, independent period/event/measure controls, and direct event history access. Contribution profile gives four KPIs and method help; attainment distribution uses shared ten-segment bars with steel-blue measured bands in both Entries and Points modes and neutral hatched unavailable bands. Event detail presents recorded results with reward in heading, six descriptive KPIs, collapsed Additional event analysis, player results and collapsed data-quality/methodology. Preserve data scope, valid-row qualifications and exact table values.

### Players and player profiles

Place period-specific assessment first, then independent performance development, then all-time Recorded results and the complete event history. The Performance overview owns the selected period and count; the radar card uses a subordinate heading without a redundant metric heading. Retain the original radar-first assessment composition: radar left, vertically centered findings right, radar first on compact screens (through 760px), with the original flat findings treatment and semantic icons. Use the shared chronological line-chart styling for player requirement attainment history, with zero-based percentage ticks, all eligible markers, first/middle/last event labels, and original exact-value tooltips. Do not invent missing observations. Keep the existing three-score layout and default assessment period. The development card exposes the already calculated Reliability and Contribution change values in dimension colors, not additional performance scores or classifications; show the exact comparison scope and missing-data explanation. Use balanced development cards on desktop and a single column through 900px. The complete event history remains sortable, newest first by default, with no unnecessary pagination. On compact screens the event column is sticky, at least 144px wide, and the scroll region is keyboard-accessible. No calculation or eligibility changes.

Align classification distribution, coverage and table headings to the containing card's gutters. Clickable category rows retain neutral hover, active borders and keyboard focus. Group assessment period, distribution and directory under the same labelled section. Use Event history consistently for headings and shortcuts.

### Signals

Show the comparison scope first, then the Performance attention centre, the comparable aggregate overview and the detailed six-metric matrix. Use neutral action-group surfaces with existing semantic count/icon colors. Show the four groups in a two-column grid above 680px and a single column on mobile; retain the priority-first order, selected state, coverage and existing player lists. Present short action cues on group controls and full suggested actions above the selected list. Keep the attention list horizontally scrollable with a sticky player column on compact screens (minimum width 132px to prevent character-by-character wrapping). Offer the Signal matrix destination in the shared On this page navigation; it focuses the heading without modifying the route or filters. Preserve all thresholds and interpretation guidance in the native expandable matrix explanation; keep marker interaction instructions visible. The assessment and scoring model are unchanged.

Present the comparison period as quiet unboxed contextual metadata between page navigation and the first analytical section. Use supporting-text size, neutral labels, modest emphasis on latest event and explicit baseline event names; stack on narrow widths.

Dashboard Performance pulse and Signals Performance change overview share `performanceSignalSummary()`, including the comparison scope, four identical KPIs and threshold labels, outcome colors, and assessment coverage within a single card. One divider separates the KPI strip and coverage; the summary and matrix retain their 16px gap. Page-specific coverage explanations preserve the independent Dashboard assessment period and Signals baseline eligibility context. Comparison links share the neutral interaction color and keyboard heading focus fits the text rather than spanning the full page.

### Compare

Keep Compare a single dedicated route with two modes (Players / Events), with mode-specific page heading and browser title (Compare players / Compare events) and unchanged primary navigation label, plus contextual detail-page entry links; do not duplicate comparison modules inside detail pages. The comparison setup owns one searchable combobox per slot, adjacent A/B and optional B/C swap controls and copy link (outline chain icon before the visible label). Click the field to browse; typing directly filters current and former names using the existing global search matching. Options exclude all other chosen IDs, include a clear action for a populated slot, and support pointer selection, Arrow keys, Enter, Escape, Tab and outside dismissal. Restore the committed name after cancellation, and never require a separate native select. Use Player A/B/C or Event A/B/C consistently across the selection, summaries and tables; explain player delta direction as A minus B or A minus C, and event headline/metric differences as B or C minus reference A. The URL is the durable selection state. Use the existing segmented controls, semantic headings, sticky section actions, keyboard focus and compact table scrolling. A is the focal/reference subject and uses gold (#E8C66D), B steel blue (#8BAED3), optional C purple (#B79AD8); metric groups use neutral typography. Light text A/B/C uses #876318/#486B8E/#785D96 and graphical marks #AB7E10/#5E87B1/#9F7BC2. All selector headings use their respective subject text color and borders blend that color 40% with the neutral line; inputs remain neutral. Gold follows slot A on swap and never signifies superior performance. A single overlaid radar uses the same six axes, full metric names, icons and direct values as the player profile; display all exact scores in subject colors at each axis with keyboard/touch/hover tooltips and an explicit named legend. Gold solid paths and filled dots distinguish the focal subject from dashed steel-blue paths and outlined steel-blue squares (visible even at equal values); missing vertices are not imputed. No player metric bar view or duplicate metric table. Combine the linked subject names (serving as the filled-circle/outlined-square legend), full existing classification labels and tooltip, Overall score and eligible-event count directly above the radar in one Metric comparison card. Separate the two columns with a neutral divider; show the Overall score difference inline for two subjects or neutral highest-minus-lowest spread for three rated subjects, rather than in a separate card. Remove the standalone player Performance overview and its aggregate dimension score tiles. Place a single circled methodology information control beside the Metric comparison heading using the existing delegated accessible tooltip pattern. Explain normalization, equal weighting, matched benchmarks, eligibility, shared period and series identity without duplicating per-axis details. Position the shared period toggle beside Metric comparison; stack the control beneath the heading on narrow screens. Keep two subject summaries side by side, with wrapping names and classification labels; three subjects use three columns on wider screens and compact rows on mobile. Recorded results remain all-time. The older shared purple reference-line token remains unchanged outside Compare. Descriptive event metrics retain their native units; neutral paired distributions preserve the 100% threshold and unavailable band. Outcome colors apply to meaningful directional changes, not concentration or coverage. Keep the two subject cards side by side where legible and selector controls stacked on narrow screens. All five navigation links include existing outline icons plus text; reduce header chrome at constrained desktop widths to preserve search and prevent overflow.

Two subjects remain the default and fully functional. Add another player/event exposes a removable third selector. An empty third slot never blocks two-subject results; selectors exclude IDs already used by another subject. C uses a distinct purple token, dotted radar path and outlined diamond, independent of semantic Reliability, Contribution and outcomes. Three-player summaries double as the legend and expose explicit show/hide controls, with at least one series visible; hiding a series removes its geometry, axis value rows and corresponding tooltip/accessible chart details. Preserve metric names, subject summaries, overall spread and recorded results; use an eye icon for Shown and crossed-eye for Hidden. B uses an outlined square in the chart and legend. Visibility is temporary and resets when the assessment re-renders. Exact percentages share an explicit 0–100% chart caption, with full units in tooltips. On mobile, use compact rows for three player summaries, not three standalone cards. Event comparison uses one shared outcome surface with reference-relative differences beneath each subject value and all six native-unit metrics grouped into Reliability and Contribution. The grouped seven-band distribution is inside the closed-by-default Additional event analysis disclosure. Keep scrolling contained at narrow widths. Zero shares and unavailable shares have distinct encodings. Use the same stacked radar labels and retain existing tables when C is absent; the comparison plot radius is 100 SVG units within the 420 × 510 viewBox, retaining the dedicated label space and collision checks; the event distribution renderer is shared. URL state stores all selected IDs and optional open slot, but not temporary visibility; swap exchanges adjacent A/B or B/C, with slot colors unchanged.

Event comparison prioritizes one combined outcome/performance card. Align linked event identity, reported points and placement in centered subject columns on wide screens; use compact left-identity/right-value rows on narrow screens. Share headline value size, weight and line-height with player comparison, including the 26px three-subject mobile value. Allow long reported counts to wrap rather than overflow. A is the reference; B/C point differences appear directly below points, with exact absolute values in tooltips; placement differences use higher/lower wording. Show all six established native-unit metrics under Reliability and Contribution, with exact values and 4px ten-segment bars, slot markers and independent shared scales. Use 0–100% for rate metrics, at least 0–150% for average attainment with 50-point expansions, and rounded native-unit maxima for points and efficiency. Unavailable observations show a dash and no bar. Two dimension columns on wide screens stack on narrower screens. Additional event analysis retains distribution, metadata, concentration and data quality, without duplicate metric values or table. Preserve open disclosure during updates and 8px divider insets. No normalized composite event score.

## Identity and sharing

### App identity

Use fixed graphite #303945 tiles with gold #E8C66D cut-out shields. Browser favicon SVG and 32px PNG retain a 20% corner radius with transparent exterior corners; app SVG and 180/192/512 PNGs retain an opaque square field. Raster assets are generated by generate_share.py using the canonical SVG geometry. The header uses the unframed adaptive shield mask; retain its accessible Dashboard link. Manifest opens Dashboard; offline functionality is not provided.


### Social previews and copy links

Use the approved branded analytical-preview direction: 1200×630 PNG, graphite #252C34 on dark canvas, gold Lambda shield on a rounded graphite field, concise title and explanatory subtitle, restrained page-specific outline illustration. For Compare use gold circle, steel-blue square and purple diamond as abstract slot markers, not fabricated data. Match the destination heading, subtitle wording and Performance intelligence eyebrow in both comparison preview graphics; keep Open Graph titles and image alt text synchronized with the graphic. Avoid cached scores and dense radar screenshots in the initial static preview. Actual player/event identity belongs in crawler-readable Open Graph titles, not a generic Dashboard title. Preview metadata is generated from the same data.js snapshot as the deployed site. The preview title and original URL should lead to the intended page; comparison share paths distinguish mode, with query parameters preserving subject IDs, period/measure and optional third slot.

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

### Shared table system and comparison views

Use the common header surface, table divider, support-size headings, tabular right-aligned numeric values and readable left-aligned text. Distinguish sortable/filterable listings from fixed-order analytical evidence. Comparison tables reuse the mobile listing toolbar, named scroll region, focus treatment and overflow hint; avoid nested evidence frames. Full mode retains the metric column, all subject columns and existing differences. Compact mode places each metric label above its values with explicit slot names and shape cues; never hide a selected subject or a two-player difference. Preserve original semantic table elements, fixed metric order, values and tooltips. Default compact through 680px, full above; choice available through 900px, independent per table across comparison selections. Use contained scrolling in full mode and responsive wrapping in compact mode. No analytical changes.

Comparison subject columns are an exception to the listing text/numeric alignment distinction: align all subject values right in Full table, including Levels completed and Reward, to match the subject headers; metric row headings remain left-aligned. Compact stacks align labels and values left. Plain value spans and tooltip controls share the 44px minimum content height and vertical centering. Preserve original recorded text, missing values and tooltips. The full Signals matrix uses the canonical profileAxes metric names, sentence case, icon above two centered word lines, and the contrast-safe dimension foreground for both icon and text (not the brighter chart marks). Keep category identity on hover/focus with an underline and existing focus ring. Keep aggregate signal/exception headings neutral and body outcomes independent. Allow contained full-table scrolling for legible headings; compact priority columns remain unchanged.

#### Signal matrix desktop fit

Allocate columns explicitly with a colgroup: Player 15%, six metrics 9% each, Performance signal 13%, Exceptions 18%. Use 8px inline cell padding, 4px for centered metric cells and headings; retain 12px metric text, the icon/word/word stack and all canonical names. Full matrix minimum width 1080px; target no horizontal scroll at 1280px and wider viewport sizes without expanding the shared page grid. Wrap secondary aggregate descriptions and exceptions rather than widening the table. Hide column allocation in mobile Compact mode to preserve the established two-column layout. Retain contained scrolling and sticky identity on narrower full-table views. Test actual rendered word ranges, all nine columns and table/document overflow.

### Sort indicator readability

Inactive table sort glyphs use the opaque secondary text color, rather than reducing opacity; active ascending/descending glyphs use the primary text role and directional shape. Preserve aria-sort and existing sorting behavior. Verify computed graphical contrast of at least 3:1 against the actual opaque header surface, including pseudo-element paint.

### Horizontal keyboard focus reveal

Use the shared horizontal reveal helper for section controls and scrollable table controls. For non-sticky table cells, account for the occupied inline-start viewport width of actual left-sticky sibling cells; expose the leading edge when a control is wider than the remaining viewport. Preserve native keyboard focus, pointer interactions, section state and vertical reveal behavior. Validate against forward and reverse traversal at narrow CSS viewports.

### Player comparison radar marker outlines

The small subject symbols beside each numerical radar-axis value are explicit SVG shapes, not font glyphs. B square and C diamond use the same 1.5px non-scaling outline; A remains a filled circle. Center each symbol/value pair using measured text width and responsive spacing. Preserve the pre-#254 plotted point styles (B 1.9px resting / 3px active, C 1.6px), which serve overlapping-data geometry, not the value-row legend. Keep the existing summary/table swatches unchanged. Verify equal value-symbol strokes, shape, spacing, color, row geometry, and visibility across themes and projects.

### Attention-centre methodology alignment

Keep the attention-centre heading full width. Align the methodology control beside the explanatory text in a dedicated two-column grid, including narrow screens; keep its icon centered in a minimum 24 × 24px target. Use the shared chart-tooltip accessible name without a duplicate overriding label. Retain all established semantic styles and action-group controls.

### Full player-directory column sizing

At widths up to 900px, the full directory uses a 1142px minimum table with explicit rank (64px), player (168px), four equal metric columns (156px each), event count (96px) and classification (190px). Preserve full labels, normal word wrapping for header text, nonshrinking sort glyphs and sticky player identity. Scrolling stays within the listing. Compact mode remains unchanged. Validate actual text and icon bounds, equal widths and document reflow at tablet and narrow mobile widths.

### Full event-results header sizing

At widths up to 900px, use an 806px minimum full-table width: Rank 76px, Player 178px, Points 120px, and three equal 144px quest-related columns. Allow header labels to wrap at word boundaries; keep sort indicators intact and contained within cells. Keep full labels, sticky player identity and scrolling within the listing. Compact presentation remains unchanged. Verify actual rendered text-line and icon bounds, equal quest widths and document reflow at tablet and narrow mobile widths.

### Comparison value-row contrast evidence

Verify the actual computed fill of the A circle and strokes of the B square and C diamond, matching their adjacent numerical value colors. Against the nearest opaque chart surface require at least 3:1 graphical contrast and 4.5:1 normal-size value-text contrast, in both themes for two- and three-player comparisons. Preserve existing geometry and outline assertions. These checks do not establish contrast against intersecting polygons or complex backgrounds; retain independent axe evidence and manual rendered review.

### Long methodology tooltip readability

Keep shared tooltip content within the layout viewport and allow detail text to wrap. Overflowing methodology help shows a scroll hint, supports Page Up/Down and Home/End while its help button retains focus, contains scroll chaining, and remains open for interactions inside its content. Escape dismisses; opening another target or reopening resets scrolling to the top. Ordinary short chart tips retain their existing interaction. Test the actual long help at a short 320×400 CSS viewport, including both scroll endpoints. This does not substitute for physical-device and assistive-technology testing.

### Expanded analytical disclosure validation

Preserve collapsed native details by default. Verify expanded Event detail analysis and data-quality content together, and populated Compare events additional analysis, in both appearances across all five browser projects. Native Enter activation reveals content and returns to a focused summary on close. Capture neutral full-page expanded screenshots and separately labelled axe observations, preserving the original collapsed route evidence and document reflow. Confirmed violations remain blocking; incomplete findings require review. Do not equate this evidence with full manual accessibility verification.

### Event outcome card contrast verification

Include exact placement values, placement differences, names, date ranges, reference labels, points, point differences and subject/metric labels in the existing computed text-contrast checks. Verify at least 4.5:1 against each resolved opaque surface. Check both reference orders of the two-event fixture and the three-subject fixture in both appearances; require a placement value for each subject and a placement difference for each non-reference subject. Preserve existing subject-color and outcome semantics; keep independent axe results rather than suppressing inconclusive findings.

### Signals matrix header visibility

Verify the actual rendered Player and Exceptions rowspan header text at full-table scroll endpoints using text-range sample points and topmost hit targets. At configured viewports, the relevant endpoint label must be visible and unobstructed; when the table fits, both labels must be visible simultaneously. Preserve sticky identity, compact/full state and original scroll position. This complements computed text contrast and cell geometry; it does not replace rendered-pixel, intermediate-scroll or real-device review.


PR #303 correction: analytical preflight 49007556457 detected a changed core digest from added graphical maximum fields. Restore the analytical core unchanged and derive graph-only references in the event presentation layer using matching valid populations. Keep parity checks intact. Synchronize fixed icon fields to #303945, browser/manifest dark panel #252C34 and canvas #191E24, generated assets through the existing generator; gold and geometry unchanged. Future palette changes must review all dependent assets and metadata. Revalidation pending.


Event detail scale presentation: use shared chart-axis typography; place the 100% caption at the reference coordinate; retain explicit minimum-requirement context and native endpoint values. Compact metric rows place the bar below label/value/note across both columns.


Semantic and editorial consistency refinement: light positive text #21754D (white-only #237A50), mark #26935E; negative text #B24450 (white-only #B34450), mark #D45A65. These are contrast-adjusted clean emerald/red Option B variants; dark semantic palette unchanged. All page headings use neutral primary typography in both themes; gold is reserved for brand and graphical focus. Assessment coverage uses the shared steel-blue supporting mark on Dashboard, Players and Signals; assessed classification distribution bars use the same mark, unavailable stays neutral and hatched. Gold principal bars remain contrast-safe #A77A10 on light tracks; retain independent role tokens even when values coincide. Color follows analytical meaning, not route or metric category. No geometry, classification, scoring, branding or data changes. CI pending.


Page-title refinement: restore neutral primary typography on all routes, including Dashboard, Event detail and Player detail, in both appearances. Gold remains for brand identity, focal graphical observations and principal scores, not general page headings. Historical decision, superseded: Dashboard latest attainment value was neutral with gold marker; see current semantic endpoint rule. Performance leader bar colors were then unchanged pending agreement on supporting steel-blue treatment. Preserve all layout, semantic outcome colors and analytics. Validation pending.


Compare players: the shared All-time / Last 3 events toggle scopes both Metric comparison and Recorded results. All-time uses unchanged generated player totals/averages; recent uses recorded rows matched by event ID (name fallback only without ID) to the latest three alliance events, counts every recorded row including zero, averages valid nonnegative points and recorded PPQ independently, and uses the lowest positive integer rank. No matching rows means zero recorded events and unavailable averages/rank. Missing events are not zero-point rows; no normalized score, eligibility or benchmark changes. Two-/three-player difference and visibility rules remain unchanged. The table caption and accessible region label follow the selected period.


Dashboard mini-chart (superseded by PR #310 and the steel-blue historical series refinement): latest available numeric label, stem and terminal marker use adaptive outcome colors; historical stems and markers use steel blue, historical numeric labels use the adaptive supporting text token; unavailable values and event labels remain neutral. Verify actual computed label colors in both appearances separately from graphical mark and contrast checks.


### Characters & history — adaptive, exception-only context

Use the shared native full-width disclosure, collapsed below Event history. Distinguish the performance assessment context (current, previous, unqualified) from the approved current physical character and operator relationships. A previous assessment is not an inactivity label; show its context beside the profile title and link exact current related assessments where available. Do not edit canonical names, IDs, confirmed relationship facts or scores to produce a display label.

Show name history within the selected character overview: current qualified name first when available, confirmed previous names with only explicitly approved date ranges, and observed AM event names separately. Never infer a rename date or operator from an observed spelling; keep former operators and transfers separate. For related characters, show concise former-name context only from exact keyed history. No redundant name-history section for unchanged names, no invented timeline. Preserve exact Unicode names and existing search aliases.

Display main/secondary identity blocks and six initially visible farm rows in paired desktop/tablet columns (from 768px), stacked on mobile. Larger lists (12 or more entries) have localized character search with normalized matching, a live result count and reversible expansion. Keep selected farm visible. Show current operator exceptions quietly, never a redundant positive confirmation. Separate individually operated and jointly operated characters, show team name and members in the summary, expand the relevant current team by default, keep former teams distinct. Former relationships retain their roles. Group only explicitly same-dated transfers or operation changes with matching kind/direction/counterparty; list undated records separately without inventing order or causality. Show localized counts, wrap exact names without document overflow, use existing neutral surfaces and text tokens. Native summary minimum 44px, visible focus, and no new analytical or outcome colors. Verify actual expanded families and name histories in both themes across browser projects and at 320px, in all five languages.

### Language switching — view continuity

Language selection changes presentation, not navigation or analytical state. Preserve the active route, current reading position (prefer the same visible semantic block over a literal pixel offset when translation reflows text), all explicit open/closed disclosure states including nested character history and participation years, active search and filter controls, table mode and horizontal scroll. Changing only the remember-language preference must not rebuild the analytical view. Static legal pages preserve the equivalent visible paragraph. Keep the selector's normal focus and closing behavior; no new persistent interaction-state storage. Test repeated switches across all five languages and both open and closed states in the full browser matrix.

### Adaptive identity overview — refinement

Retain the collapsed outer disclosure. Give the selected character, name history, individually operated characters, teams, previously operated characters and unknown-operator exceptions distinct visual hierarchy. The selected character's current and former names describe the physical character, not automatically its operator or the performance assessment. Use explicit keyed previous-name records and a reviewed single-character earlier assessment only when its label is corroborated by the actual recorded event name. A team formation or transfer date never establishes a rename date; no multi-character assessment label is automatically a former character name. Show earlier names alongside relevant transfer context without fabricating a simultaneous rename. Use exact approved names (including original Unicode).

Use compact accessible profile links for team members and transfer counterparties. Resolve explicit reviewed labels or unique exact registry routes to stable assessment IDs; no fuzzy matching or ownership inference. Unknown or ambiguous targets stay plain text. Reuse shared neutral search styling with clear control and normalized search of current and confirmed former names; keep other observed event names separately qualified. Timeline uses neutral event-type icons, actual dates and a separate undated group. Add short explanations of unknown current operators, name lineage and distinct individual/joint performance profiles rather than repeating positive ownership status. Validate with actual Symphony/Fireball/Donnata, Ares/świoniu, ANS/Urbisa and large Andzia examples in all five languages and both themes; maintain the locale-view continuity contract.
