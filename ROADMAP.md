# Development roadmap · Alliance Mobilization

Approved direction: 11 December 2026. Baseline: main `ca0fc2e` (merged #233), fourth provisional audit 9.6/10. This roadmap owns future work; AUDIT owns dated findings and verified evidence, DESIGN owns visual standards, METHODOLOGY owns calculation rules, README owns current functionality and operations.

## Development cycle

| Phase | Status | Exit criteria |
| --- | --- | --- |
| 1. Visual quality assurance | Core review complete; detail follow-up retained | Review canonical routes, populated comparisons, both themes, desktop/tablet/mobile and generated previews; log concrete issues with evidence; validate focused fixes. |
| 2. Accessibility and interaction | In progress | Review incomplete axe findings; verify contrast, keyboard focus, zoom, touch and assistive technology; distinguish physical-device checks from emulation. |
| 3. Technical consolidation | Planned | Extract cohesive shared components and analytical functions incrementally; preserve calculation and rendering parity; reduce redundant CSS with evidence. |
| 4. Performance optimization | Planned | Compare raw runtime artifacts against comparable baselines; measure production loading separately; optimize measured bottlenecks only. |
| 5. Analytical comprehension | Planned | Evaluate representative governor and leadership tasks; improve terminology and explanations only where justified; no additional KPIs by default. |
| 6. Verification and fifth audit | Planned | Close or explicitly defer findings, validate changes, reassess the same eight criteria using documented evidence. |

## Phase 1 — visual review

Reference: [successful CI 48821128697](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/48821128697), source at PR #233 head `2ee2de7` (documentation-only relative to functional baseline). Screenshot artifacts: [desktop](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/48821128697/artifacts/16543001313), [tablet](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/48821128697/artifacts/16544235826), [mobile](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/48821128697/artifacts/16541836538), [Firefox](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/48821128697/artifacts/16541856913), [WebKit](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/48821128697/artifacts/16543221279), [share previews](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/48821128697/artifacts/16541856549). Archives were retrieved; links expire per Actions retention.

Review matrix: Dashboard, Events, event detail, Players, player profile, Signals, empty Compare, two/three-player Compare, two/three-event Compare and expanded analysis; light/dark; 1440/768/390px plus narrow edge cases; keyboard, hover, touch and empty states. Check typography, hierarchy, spacing, alignment, colors, charts, labels, tables, indicators, navigation, disclosures, preview identity. Record actual observed findings separately from hypotheses and automated results.

### Initial findings

| ID | Evidence | Finding | Priority / disposition |
| --- | --- | --- | --- |
| V01 | Light desktop Chromium full-page overview montage | Coherent page hierarchy and reading surfaces across nine captured states at overview scale. | Positive baseline; detail review still required. |
| V02 | Light three-player comparison crops: desktop Chromium, mobile Chromium and mobile WebKit | Stacked marker-coded values remain readable in the sampled high-score overlap case; no visible label collision with plot. | Verified sampled case; retain regression tests. |
| V03 | Same three-player comparison crops | Plot occupies a relatively small fraction of the comparison card, with generous clearance and vertical whitespace. | #237 merged after CI 48828170772 passed on infrastructure retry. Desktop/mobile three-player dark and light overview captures reviewed; no visible collision at overview scale. |
| V04 | Dark desktop/mobile overview montages, event comparison | Sticky navigation and skip link appear partway through full-page captures taken after interaction. | Closed for sampled states: #235 merged, all eight jobs passed in CI 48824621882; regenerated dark two-/three-event, expanded/collapsed captures reviewed at desktop, tablet and mobile overview scale. |
| V05 | All eight generated social preview PNGs, CI 48824621882 | Comparison graphics retain obsolete mode title wording and event eyebrow; other preview compositions coherent. | #236 merged after CI 48827267239 passed all eight jobs. Revised comparison graphics reviewed from CI 48828170772; correct titles, eyebrow and unclipped subtitle. Actual Discord embedding remains outstanding. |
| V06 | Screenshot archive inventory, CI 48828170772 | Light route scans capture three-subject comparisons only; two-subject and expanded event comparison evidence missing. | #238 merged at `88300e7` after all eight jobs passed in CI 48830704203. All four new captures verified in desktop/tablet/mobile archive inventories and overview montages; no gross layout anomalies observed at overview scale. Firefox/WebKit archive contents not manually inspected. |
| V07 | Light overview montages from CI 48830704203, empty Compare on tablet/mobile | Visible H1 focus outline in neutral route evidence, unlike newly added comparison captures. | #239 merged at `ffaf29a`, all eight jobs passed in CI 48836111339. Sampled Firefox and WebKit light empty Compare overview no longer shows H1 focus outline. Not a production defect. |

Core visual overview review complete; all 13 light states reviewed at overview scale across Chromium desktop/tablet/mobile and Firefox/WebKit, using CI 48830704203 and 48836111339. Dark comparison states and sampled canonical overviews reviewed earlier; latest dark overview montages prepared but detailed inspection remains outstanding. Retain V01 component-level visual/interaction review as follow-up alongside Phase 2, rather than invent further design changes. Physical devices and real Discord preview verification remain separate manual tasks.

## Phase 2 — accessibility evidence

Raw axe reports from [CI 48836111339](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/48836111339) reviewed: 90 route/theme/project scans, zero confirmed violation rules; 62 scans contain an incomplete color-contrast rule, no other incomplete rule types. Across the reports there are 1,092 incomplete node observations (repetitions across routes/configurations, not unique defects). Reasons: image node 674, non-text characters 180, pseudo-element 122, partially obscured 62, overlapped 44, short text 10. Group follow-up by component rather than browser duplication.

| ID | Component / issue | Planned verification |
| --- | --- | --- |
| A01 | Dashboard mini-chart percentage labels over reference/track pseudo-elements | #240 merged at `270399e` after CI 48837830076 passed on infrastructure retry. All five projects measured identical ratios: light historical 6.46:1, latest 9.66:1; dark historical 6.69:1, latest 12.46:1. Computed color pairs verified; visual layering remains separate. |
| A02 | SVG axes, radar labels and comparison distributions | #241 merged at `a6eba07` after all eight jobs passed in CI 48840497295; 150 route-level computed text color-pair measurements across five projects, range 5.51–12.46:1. #242 merged at `cad1894` after all eight jobs passed in CI 48842058593; 260 route-level graphical/text pair observations, minimum graphical 3.09:1 and distribution text 6.46:1. Internal overlap and rendered-pixel verification remain separate. |
| A03 | Partially obscured section navigation and table headers | #243 merged at `d933041` after all eight jobs passed in CI 48844167262: named Full player directory region, native keyboard scrolling, visible focus, contained width and Compact restoration at 320 CSS px verified across five projects. #244 merged at `f879785` after all eight jobs passed in CI 48845798934; 344 route-level header/navigation text pairs, range 4.95–15.54:1. #245 merged at `53fee15` after all eight jobs passed in CI 48853902026; 116 sort indicator pairs, range 5.80–14.03:1, aria-sort preserved. #246 merged at `f10899e` after all eight jobs passed in CI 48855506496; explicit horizontal keyboard reveal fixed clipping across five browser projects at 320 CSS px. #247 merged at `31f4a46` after CI 48857652186 passed on infrastructure retry; sticky profile event-history focus verified. Other table variants and actual painted overlap remain separate. |
| A04 | Remaining pseudo-element, short-text and non-text cases | Classify individually; verify actual surface and semantic purpose, not blanket exemptions. |
| A05 | Physical iOS, real zoom, screen reader and task navigation | Manual verification remains outstanding; no WCAG conformance claim. |


## Working agreements

Before submitting a PR: verify selectors and route fixtures against current production markup and existing tests; inspect all changed call sites and shared layout behavior; favor extending established helpers over parallel implementations. Run focused browser checks locally when a runnable checkout and browsers are available, otherwise explicitly record that CI is the first execution. For a known defect, submit the fix with the regression test instead of repeating a test-only round. Keep acceptance thresholds unchanged, add meaningful diagnostic context, and batch related verification where practical. Do not equate source review with executed validation.

Small focused PRs; validate before merge; preserve both appearances, responsive and sharing behavior; update relevant documentation; do not alter scoring without explicit agreement; do not relax tests to obtain a green build. Every finding needs a route, state, viewport/theme, evidence and acceptance criterion. No automatic increase of audit score.

### Early infrastructure resilience (Phase 3 dependency)

Repeated optional Microsoft apt feed failures justify bringing browser installation resilience forward. Keep all existing required gates; isolate only dedicated Microsoft feed files on ephemeral runners, restore them on exit, retain signature verification, and bound retries. Validate the shared installer across browser and performance jobs before resuming A04.
