# Website audit — 10 December 2026

## Baseline and evidence

Previous comprehensive review: 8.3/10; 36 passing browser tests, eight page types, 24 screenshots. Exact previous category scores not recovered. This is a new equal-weighted expert rubric; the change of 0.8 is directional, not a fully like-for-like measured improvement.

Reviewed merged PR #175 (commit 69efd1ab088b7e457ffb2e27206b2ed035ad2b45), source and documentation, plus successful GitHub Actions run 48617242329: 66/66 browser tests across desktop, tablet and mobile; source/data validation passed. Existing tests include extended viewport reflow, keyboard focus, contrast-token checks, compact/full tables, navigation, sorting and filtering. Fresh screenshot visual inspection, physical iOS testing, complete rendered contrast audit, screen-reader verification, Lighthouse and usability sessions were not performed. This is not a WCAG conformance claim.

| Criterion | Score / 10 | Evidence / remaining gap |
| --- | ---: | --- |
| Analytical clarity | 9.5 | Documented metric scope, denominators, missing data and definitions; retain real-user comprehension checks. |
| Visual consistency | 9.3 | Restrained color semantics, neutral distributions and ranking typography, shared card patterns; manual screenshot check outstanding. |
| Information architecture | 9.2 | Distinct dashboard and event analysis, consistent in-page navigation; two Events versions and some missing headings. |
| Usability | 9.2 | Shared search, filters, sorting, context and attention centre; validate analytical controls with users. |
| Responsive experience | 9.1 | Compact/full listings and reflow coverage; physical-device and Safari checks outstanding. |
| Maintainability | 9.0 | Documentation, shared renderers and tests; large JS/CSS and parallel event implementations remain. |
| Quality assurance | 9.0 | 66 passing tests, screenshots and source/data validation; extend beyond Chromium. |
| Accessibility | 8.5 | Keyboard/focus support, semantics and partial contrast tests; complete WCAG 2.2 evaluation outstanding. |
| **Mean** | **9.1** | Provisional expert assessment of the merged baseline, not a Lighthouse score. |

## Next iteration

- Dashboard: collective Performance leaders heading and explicit all-time scope.
- Players: grouped period controls, stable Governor directory title and subordinate distribution/listing headings.
- Player profile: Performance signal promoted to H3; findings nested at H4.
- Original Events overview: visible Alliance performance and Event history; original detail: Recorded results and Event comparison.
- Beta: target actual history heading; preserve progressive disclosure. Signals: retain its action-oriented hierarchy.
- Brand identity: favicon, Apple touch icon, standalone manifest and deploy packaging. No offline promise.
- Remaining priorities at the time of this audit: choose a single Events experience after comparison, inspect screenshots, real Safari/iOS and screen-reader checks, accessibility evaluation and performance measurement, task-based usability checks.

## References

- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- W3C WAI heading structure: https://www.w3.org/WAI/tutorials/page-structure/headings/
- NN/g heading scanning: https://www.nngroup.com/articles/layer-cake-pattern-scanning/
- Apple Safari web app icon configuration: https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html
- Web app installation: https://web.dev/learn/pwa/installation

## Post-audit consolidation — 10 December 2026

Decision: the former Beta experience is now the sole Events overview/detail. Six canonical page types remain. Dashboard ends with Player performance; duplicate historical overview and event history modules were retired. Sticky section navigation uses one active underline without a competing baseline. Audit scores above remain historical; no new score is claimed.


## Second assessment — 10 December 2026 (post-consolidation)

### Evidence and method

Reviewed main at `55bc2fbcfefd00f2cc1c814d406bfd73a48915c6` (merged PR #178), source, documentation and successful [validation run 48627583733](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/48627583733): 69/69 tests (23 each desktop, tablet, mobile), source/data validation and screenshot export. Retrieved [current screenshots](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/48627583733/artifacts/16445378364) and [prior baseline screenshots](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/48617242329/artifacts/16439263495). Visually reviewed all 18 current full-page views (six page types at widths 1440, 768 and 390px), inspected heading/region renderers and compared full-page Dashboard heights. Same eight equally weighted expert criteria as the previous 9.1 assessment. The first 8.3 score remains a directional historical baseline; its full category rubric is unavailable. No new Lighthouse, network-performance measurements, full WCAG evaluation, screen-reader/real-device Safari or usability sessions; the recent successful CI run is reused as evidence, not independently rerun. Screenshot artifact links expire according to Actions retention.

| Criterion | Previous | Current | Reason |
| --- | ---: | ---: | --- |
| Analytical clarity | 9.5 | 9.5 | Existing scope, data quality and definitions retained; no new analytical capabilities. |
| Visual consistency | 9.3 | 9.4 | Actual screenshot review confirms coherent identity, single section underline, consistent card/metric hierarchy; title focus decoration merits review. |
| Information architecture | 9.2 | 9.6 | Four primary destinations, one Events implementation, six canonical page types, Dashboard reduced to three sections. |
| Usability | 9.2 | 9.4 | Less duplication and scroll effort; persistent section navigation; legacy URLs retained. |
| Responsive experience | 9.1 | 9.2 | Full-page visual inspection at three widths and current extended reflow tests; mobile navigation discoverability still improvable. |
| Maintainability | 9.0 | 9.3 | Retired duplicate event renderers and styles; raw app.js and styles.css combined reduced from 363,470 to 343,510 bytes; monolithic files remain. |
| Quality assurance | 9.0 | 9.2 | 69 passing checks, canonical route and all-event result parity assertions, screenshots inspected; no cross-browser/a11y automation yet. |
| Accessibility | 8.5 | 8.7 | Better semantic headings, visible focus, sticky section clearance, reduced-motion and partial contrast tests; complete conformance unverified. |
| **Mean (rounded)** | **9.1** | **9.3** | Heuristic assessment, not a standardized tool score. |

### Measured Dashboard reduction

Same screenshot widths and unchanged event dataset; height includes all page content and footer. This measures vertical content length, not network speed or reading time.

| Width | Previous height | Current height | Reduction |
| --- | ---: | ---: | ---: |
| 1440px | 2747px | 2340px | 14.8% |
| 768px | 3118px | 2464px | 21.0% |
| 390px | 4330px | 3240px | 25.2% |

### Hierarchy and visual follow-up

- Dashboard: retain three H2 sections and existing H3 leader/listing headings. Latest event name is visually a linked subheading but rendered as an anchor; make it a semantic H3. Treat Recent alliance points as a labelled figure/caption, not another major section.
- Events: retain all five H2 sections and grouped H3/H4 metric hierarchy. Align section navigation's Event history label with the visible Event-by-event results heading (prefer Event history for both, where it describes historical events).
- Event detail: native Additional event analysis and Data quality and methodology summaries are appropriate collapsed controls, but the expanded contribution/attainment H3s currently lack their own semantic H2 parent in the heading outline. Give the disclosure a meaningful level-two section heading without duplicating text or breaking keyboard disclosure behavior; verify screen-reader heading navigation. Keep the table as a major section.
- Players: H2 Player performance and H3 Performance distribution/Governor directory are correct. Give the shared assessment-period wrapper a real labelled section, and consider jumping to the H2 (including its period toggle) rather than bypassing it for the first distribution destination. No extra visible heading needed.
- Player profile: current Overview, Development, Recorded results, Event-by-event results hierarchy is strong. Preserve Name history as a disclosure and findings under H3 Performance profile. Align Event history shortcut wording with the visible heading; optional H3 Assessment scores only if a real comprehension need is found.
- Signals: H2 Performance attention centre and dynamic H3 action group are useful. H2 Performance signals is vague beside H2 Performance signal matrix; rename the summary to Performance change overview (nav: Change overview) and label its card/region with its heading. Keep Latest event/Baseline as a scope label, not a new H2.
- Page-wide: normal scripted route screenshots show a rectangular outline around the H1. Current default route input modality is keyboard. Investigate initial loads versus actual keyboard activation; avoid decorative focus rings on ordinary loads while preserving genuine keyboard focus, skip-to-content and accessible route announcements. Do not blanket-remove focus styling.
- Mobile: the scrollable section bar works and avoids document overflow, but later destinations may be off-screen with little affordance. Test an overflow-only fade/edge cue that does not cover labels or hide focus. Verify ordinary Tab traversal and focused controls are not obscured by the two sticky layers.
- Main navigation: consider native hash links for primary page destinations (open-in-new-tab, copy address, browser semantics), with aria-current=page; keep in-page controls and their aria-current=location distinct. Preserve Back/filter state and keyboard behavior.

### Recommended next steps

1. Focused hierarchy/polish PR: semantic Dashboard event title, consistent history labels, Signals summary heading, event disclosure semantics, labelled Players grouping and initial focus/overflow discoverability; no new metrics or large modules. Extend heading-outline and focus tests.
2. Accessibility and real-browser verification: automated axe checks plus manual keyboard/zoom/contrast and screen-reader testing, Safari/WebKit and iOS installation; do not claim WCAG 2.2 AA solely from current tests.
3. Measure runtime performance and payload (app.js 176,332 bytes; styles.css 167,178; data.js 442,499, raw repository sizes only). Establish Lighthouse/Core Web Vitals baselines before prioritizing split/bundle/caching work. Verify task success with representative governors and leadership.

No production modifications were made during the assessment itself. References remain the W3C WAI heading guidance, WCAG 2.2 (including reflow, headings/labels and focus not obscured) and NN/g layer-cake heading scanning guidance above.

### Implementation follow-up (PR #179)

The focused hierarchy/navigation recommendations were implemented on the same audit branch: linked H3 latest-event name and figure caption, consistent Event history labels, labelled Players grouping and first jump, Performance change overview, native event-detail disclosure H2 markup, native primary navigation links, quiet programmatic page-title focus and overflow-only edge cues. The separate historical comparison document was removed on request; the decision and historical audit scores remain here. Automated regression coverage is updated; validation is pending. Actual accessibility-tree behavior, WebKit/physical iOS, comprehensive accessibility audit and runtime performance measurements remain separate follow-up work. The 9.3 score above describes the pre-refinement assessment and is not increased without a subsequent review.

## Third assessment — 11 December 2026

Baseline: main 04ef78f; successful validation run 48656135576 and deployment run 48656797081. Current Chromium screenshot archive and eight social preview graphics reviewed at desktop, tablet and mobile widths, plus selected narrow-screen captures. Heuristic overall score 9.4/10 (previous 9.3), equal-weighted criteria: analytical clarity 9.7, visual consistency 9.5, information architecture 9.6, usability 9.4, responsive experience 9.2, maintainability 9.3, QA 9.6, accessibility 8.8. No complete WCAG, WebKit/Firefox, runtime performance or user testing; direct production retrieval was unavailable.

Priority 1: simplify event comparison outcome, differences and distribution; collapse detailed data quality. Priority 2: Dashboard 40:60 split, continuous baseline, shorter event labels and 320px KPI collision. This follow-up implements both in one PR; validation and visual review pending. Next: spacing/typography consistency, Signals density, cross-browser/accessibility/performance checks and gradual modularization.

### Implementation follow-up — spacing and typography

Phase 1 merged as db7df85 after successful validation run 48728341811 (source/data and browser steps passed). Fresh visual review and production deployment verification remain outstanding. Phase 2 consolidates shared type sizes, section heading clearance, major section spacing and standard card/table header gutters, while preserving intentional compact and featured treatments. Extended reflow assertions check computed styles across primary and detail routes. Phase 2 validation and visual review pending; Signals hierarchy, cross-browser/accessibility/performance checks and modularization remain subsequent work. No new audit score is claimed.

Dashboard follow-up in phase 2: replace the previous 40:60 split with a one-third / two-thirds desktop KPI/chart split at the user's request. The chart divider aligns with the first supporting KPI column boundary; mobile stacking remains unchanged. Add computed geometry assertions; validation pending.

### Compact comparison and Signals refinement

PR #191 merged as 389b58b after successful validation run 48729384930. Phase 3 combines the user's further compact-event-comparison challenge with a targeted Signals clarity pass: one outcome/performance card, one distribution card, one collapsed supplementary analysis disclosure, explicit native-unit differences and population explanations. Keep the Signals matrix directly accessible rather than hiding required investigative controls. No scoring or dataset changes. CI and comparative screenshot measurement pending; cross-browser/accessibility/performance checks and code modularization remain future rollout work.

### Phase 3 validation and phase 4 implementation

PR #192 merged as 1bb586a after successful validation run 48730422068. Comparison screenshot height versus the 04ef78f audit baseline: two-event mobile 3842→2497px (−35%); three-event mobile 4506→2691px (−40%), tablet 3334→2189px (−34%), desktop 3085→2287px (−26%). Three-player mobile comparison is 2492px in the same archive, so three-event mobile is now 8% longer. Screenshots are matched test states, not controlled timing or usability benchmarks. Mobile metric group labels wrapped awkwardly; adjust natural case/tracking and narrow icon treatment in phase 4. Add targeted Firefox desktop and WebKit mobile emulation, and an axe-core baseline across canonical and populated comparison routes. Findings are not yet known; no compliance claim. CI and visual review pending. Runtime performance assessment and gradual modularization remain subsequent work.

### Phase 4 validation and phase 5 implementation

PR #193 merged as ad6adf2 after successful validation run 48731589160. All 45 scans across five projects completed, with zero confirmed axe violations. Incomplete findings: color-contrast in 30 scans (450 node occurrences) and aria-prohibited-attr in 10 scans (20 occurrences, four distinct markup patterns). These are manual-review flags, not confirmed failures. Give the three named containers valid group roles and help-enabled change badges native button semantics. Introduce blocking confirmed-violation and prohibited-ARIA regression checks, retain other incomplete findings for review. Phase 5 introduces a separate serial Chromium runtime measurement step (three fresh samples each for desktop/mobile, cold load/paint, local resource sizes, CDP script and task time, warm route readiness and compressed source estimates). Actual results pending; no field CWV, physical-device or production-network claims. Use the measurements to prioritize optimization and gradual modularization.

### Phase 5 validation and phase 6 implementation

PR #194 merged as 8ae2d5f after successful run 48733058111 and successful Pages deployment 48733779977. All 45 accessibility scans: zero confirmed violations and zero unresolved prohibited-ARIA attribute checks; 30 color-contrast rule-level incomplete findings remain for manual review. Three-sample local unthrottled Chromium medians (desktop/mobile): load 101/95.1ms, FCP and observed LCP 52/48ms, CLS 0.08/0, script 34.56/33.63ms, warm route readiness 60.3–108.9/49.6–97.8ms. Principal source assets: 865,992 raw bytes; gzip estimate 152,482, Brotli estimate 116,190. Local timings are not field measurements. First maintainability-oriented extraction moves Compare state, picker and rendering functions unchanged into compare.js, keeping route and delegated event binding in app.js. Update script order, deployment trigger/copy, syntax checks and performance asset collection. User-directed design follow-up replaces scrollbar-like coverage with a ten-segment exact proportional bar shared by all active horizontal analytical indicators, and uses cool-gray reference thresholds; violet remains comparison-only. Regression and visual review pending. Further modularization should be incremental; manual contrast and physical-device verification remain open.

User follow-up in PR #195: use ten rather than twenty segments for all four active proportional bar families, and replace the Dashboard recent-points lollipops with uncapped event-level average requirement attainment for the last five recorded events, including a neutral 100% reference. Retain the featured latest points KPI and all existing calculation scopes. Validation and screenshot inspection pending.

### Phase 6 validation and connected-divider follow-up

PR #195 merged as 2b3a0d7 after successful validation run 48735155528. The 45 axe scans reported no confirmed violations and only inconclusive color-contrast checks remain. Local desktop/mobile medians: load 90/90.2 ms, observed FCP/LCP 60/100 ms, CLS 0.08/0, script 33.04/30.45 ms, warm routes 57.4–99.7/61–98.4 ms. Rendered screenshot archive confirms the ten-segment bars and Dashboard requirement-attainment chart. The second extraction moves Dashboard functions and independent ranking/period state into dashboard.js with unchanged analytical formulas. Follow-up adds the matching Explore players heading action and connects existing KPI divider intersections on shared surfaces; independent cards retain their gutters. New tests assert actual boundary geometry, route links and responsive behavior. Fresh validation, visual review and post-merge deployment pending. No new audit score or field performance claim.

Additional user refinements in PR #196: reduce all shared ten-segment analytical bars to 6px (previously 10px, or 8px for leaders). Add the existing accessible information-tooltip pattern beside Recent requirement attainment, explaining its actual event-level calculation, exclusions and distinction from Requirement met. No analytical changes; fresh CI and visual review pending.

### PR #196 validation and visual-system correction

PR #196 merged as 5ddab4d following successful validation run 48737065598 (source, browser and performance steps passed). User feedback supersedes the connected-divider proposal: preserve 8px breathing room at both ends of internal vertical separators, including Latest event, while retaining horizontal rules and aligned grid geometry. Replace connection assertions with inset-stroke assertions. Centralize the 6px bar height and 1–3px gap/radius micro-dimensions as analytical tokens, intentionally separate from 4px structural spacing. Replace the Signals period card with unboxed contextual text, retaining the exact latest/baseline dates and existing analysis. Fresh validation and visual review pending; no new audit score or analytical changes.
