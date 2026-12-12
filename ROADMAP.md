# Development roadmap · Alliance Mobilization

Approved direction: 11 December 2026. Baseline: main `ca0fc2e` (merged #233), fourth provisional audit 9.6/10. This roadmap owns future work; AUDIT owns dated findings and verified evidence, DESIGN owns visual standards, METHODOLOGY owns calculation rules, README owns current functionality and operations.

## Development cycle

| Phase | Status | Exit criteria |
| --- | --- | --- |
| 1. Visual quality assurance | Automated coverage established; manual review open | Review canonical routes, populated comparisons, both themes, desktop/tablet/mobile and generated previews; log concrete issues with evidence; validate focused fixes. |
| 2. Accessibility and interaction | Automated refinement consolidated; manual backlog open | Review incomplete axe findings; verify contrast, keyboard focus, zoom, touch and assistive technology; distinguish physical-device checks from emulation. |
| 3. Technical consolidation | In progress | Extract cohesive shared components and analytical functions incrementally; preserve calculation and rendering parity; reduce redundant CSS with evidence. |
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

Core automated overview capture coverage is established. Earlier manual screenshot inspection claims cannot be independently substantiated here; rendered visual review remains open, alongside physical devices and real Discord preview verification.

## Phase 2 — accessibility evidence

CI 48861624265 independently confirmed 90 scans, zero confirmed violations and 62 incomplete color-contrast scans (1,092 repeated node observations). Dedicated computed contrast checks provide complementary evidence, not a blanket resolution of all incomplete findings. Retain raw artifacts for manual review.

| ID | Component / issue | Planned verification |
| --- | --- | --- |
| A01 | Dashboard mini-chart percentage labels over reference/track pseudo-elements | #240 merged at `270399e` after CI 48837830076 passed on infrastructure retry. All five projects measured identical ratios: light historical 6.46:1, latest 9.66:1; dark historical 6.69:1, latest 12.46:1. Computed color pairs verified; visual layering remains separate. |
| A02 | SVG axes, radar labels and comparison distributions | #241 merged at `a6eba07` after all eight jobs passed in CI 48840497295; 150 route-level computed text color-pair measurements across five projects, range 5.51–12.46:1. #242 merged at `cad1894` after all eight jobs passed in CI 48842058593; 260 route-level graphical/text pair observations, minimum graphical 3.09:1 and distribution text 6.46:1. Internal overlap and rendered-pixel verification remain separate. |
| A03 | Partially obscured section navigation and table headers | #243 merged at `d933041` after all eight jobs passed in CI 48844167262: named Full player directory region, native keyboard scrolling, visible focus, contained width and Compact restoration at 320 CSS px verified across five projects. #244 merged at `f879785` after all eight jobs passed in CI 48845798934; 344 route-level header/navigation text pairs, range 4.95–15.54:1. #245 merged at `53fee15` after all eight jobs passed in CI 48853902026; 116 sort indicator pairs, range 5.80–14.03:1, aria-sort preserved. #246 merged at `f10899e` after all eight jobs passed in CI 48855506496; explicit horizontal keyboard reveal fixed clipping across five browser projects at 320 CSS px. #247 merged at `31f4a46` after CI 48857652186 passed on infrastructure retry; sticky profile event-history focus verified. Other table variants and actual painted overlap remain separate. |
| A04 | Remaining pseudo-element, short-text and non-text cases | #249 merged at `40d983a` after CI 48861624265 passed all eight jobs. 90 scans, zero confirmed violations, 62 incomplete color-contrast scans and 1,092 repeated node observations. Desktop report inspection confirms remaining score denominators, comparison visibility labels and event summary text among the unresolved elements. #250 merged at `397a215` after all eight jobs passed in CI 48863800182; 110 score-card text pairs across five projects, range 4.61–12.46:1. Keep raw artifacts and no blanket exemptions. |
| A05 | Physical iOS, real zoom, screen reader and task navigation | Manual verification remains outstanding; no WCAG conformance claim. |


## Working agreements

Before submitting a PR: verify selectors and route fixtures against current production markup and existing tests; inspect all changed call sites and shared layout behavior; favor extending established helpers over parallel implementations. Run focused browser checks locally when a runnable checkout and browsers are available, otherwise explicitly record that CI is the first execution. For a known defect, submit the fix with the regression test instead of repeating a test-only round. Keep acceptance thresholds unchanged, add meaningful diagnostic context, and batch related verification where practical. Do not equate source review with executed validation.

Small focused PRs; validate before merge; preserve both appearances, responsive and sharing behavior; update relevant documentation; do not alter scoring without explicit agreement; do not relax tests to obtain a green build. Every finding needs a route, state, viewport/theme, evidence and acceptance criterion. No automatic increase of audit score.

### Early infrastructure resilience (Phase 3 dependency)

Repeated optional Microsoft apt feed failures justify bringing browser installation resilience forward. Keep all existing required gates; isolate only dedicated Microsoft feed files on ephemeral runners, restore them on exit, retain signature verification, and bound retries. #248 merged at `c613109` after all eight jobs passed in CI 48860760796. Normal installation verified; actual outage recovery remains unproven. Resume A04.

## Manual verification backlog (Phases 1–2)

- [ ] Inspect rendered overview and detail screenshots in both appearances and all target widths; verify chart layering, adjacent graphical marks, focus outlines and remaining inconclusive axe nodes with actual visual evidence.
- [ ] Verify keyboard traversal of remaining sticky table variants, pointer/touch interactions and real browser zoom to 400% where applicable.
- [ ] Test physical iOS Safari and a representative Android browser; verify touch targets and scroll behavior.
- [ ] Conduct screen-reader tasks with VoiceOver/Safari and NVDA/Firefox or Chromium, including navigation, search, charts, sorting and Compare.
- [ ] Verify real Discord embeds for shared routes.

These tasks remain open, not passed or exempted. Continue automated regression checks throughout Phase 3; revisit before the fifth audit. No WCAG conformance claim.

## Phase 3 — technical consolidation

Start with a low-risk test foundation: centralize the six identical canvas color parsing and WCAG luminance implementations in `tests/contrast-tools.cjs`. Install the helper only in Playwright documents via `addInitScript` in the shared fixture; keep selectors, surface resolution, thresholds, logs and assertions unchanged. #251 merged at `630d271` after all eight jobs passed in CI 48864919379; all 470 logged contrast measurement records matched PR #250 exactly. Next: extract independent formatting, sort normalization and icon vocabulary to shared-ui.js without changing definitions. Include the asset in versioned HTML, deployment triggers and copy list, syntax preflight and runtime resource evidence. Preserve page/data parity; defer more coupled analytics until dependency mapping.

### Shared analytical core

#252 merged at `ad8931c` after all eight jobs passed in CI 48867317687; deployment 48868708196 started, final deployment verification remains open at time of writing. Extract 15,156 characters of unchanged classification, metric definitions, numerical helpers, event analytics, historical profiles and signal computations into analytics.js. Keep stateful caches and rendering in app.js. Add independent Node VM validation against regenerated data and a deterministic analytical digest for later comparisons. This first digest is a baseline, not proof of historical numerical parity. Preserve Excel automation, methodology, asset versioning and deployment integration.

Next consolidation: #253 merged at `ec2c4ba`, CI 48868990184 passed all eight jobs. Baseline analytical digest `f0b379b5f6c0abfbabf6338adc38ce3607063b3600689f4848082876f3bfb2c9`. Move unchanged pure signal summary and event mean helpers into analytics.js. Include requested B/C radar marker outline parity fix and regression coverage. Verify unchanged fingerprint with identical input data and all browser gates before merging.

#254 merged at `4675957` following successful CI 48872307829 and identical analytical digest. User clarified radar symbol scope; prioritize correction of numeric value-row symbols, restore plotted point styling, verify actual target, then resume technical consolidation. No new analytical changes in this focused follow-up.

#255 merged at `18bdcce` after all eight jobs passed in CI 48873792241 and the original analytical digest matched. Actual rendered visual confirmation remains open. Next extract recent assessment construction and signal filtering/sorting into analytics.js, leaving the caches and UI state in app.js. Preserve the existing digest and add an independent recent/filter digest with current workbook data as a new baseline, not a retroactive proof of parity. No scoring or workbook changes.

#256 merged at `7db3fe4`; CI 48875029270 passed all eight jobs. Original analytical digest unchanged; recent/filter baseline `2004a9868f02f4a34774fc170bd82c30a074134d4266bf64f3864ce73c2a757b` established. Focused UI follow-up: normalize C-only swatch dimensions outside radar SVG, validate shared player/event markers before resuming Phase 3. No analytical or workbook changes.

#257 merged at `093e74d`; CI 48876785440 passed all eight jobs after correcting the hidden-label test, with both analytical digests unchanged. Rendered optical review remains open. Resume Phase 3 by extracting the attention-centre grouping and ordering into analytics.js; retain UI metadata and state in app.js. Extend DOM-independent validation with threshold, missing-evidence, tie-order and reconciliation fixtures and a separate attention digest baseline. Preserve existing formulas and both established digests.

#258 merged at `a54efd2`; CI 48878004963 passed all eight jobs. Original and recent digests matched; attention baseline `8e214588f17f4c16c2d77687ac2b1c02e56f3138524a9e896e64a0b244822feb` established. Next extract player-directory ranking, alias/category filtering and sorting into analytics.js, leaving period-row assembly and state in app.js. Add both-period and synthetic independent tests; preserve all three existing fingerprints. No methodology or visual changes.

#259 merged at `8154756`; all eight jobs passed in CI 48879169104. Three established digests matched; directory baseline `364c486e2d3bf52bd3fd6ee5e2cb90627ce6f22246b6acf8d1e1b0b7da637a53` established. Next extract player assessment summary, period-row preparation, recent ordering and classification transition helpers; retain cache and display label responsibilities in app.js. Compare production period rows against the previous independent formulas and preserve all four digests. No scoring or UI changes.

#260 merged at `434357b`; all eight jobs passed in CI 48880102100, with all four established analytical digests unchanged. Next extract the native-unit event comparison model and shared metric scale/development value functions, preserving labels, units and reference semantics. Keep comparison formatting, interaction and rendering separate. Add independent ordered-pair and recent-triple parity checks in both measures and a separate event comparison digest baseline. No scoring, workbook or design changes.

#261 merged at `84b0ed9`; all eight jobs passed in CI 48881001606, with four established fingerprints unchanged and event comparison baseline `68916b877a85b548f975de048a2074b6515795fdedd222afc5019c0bd0ee84b0`. Pause further analytical extraction to address reported player radar label collisions after period changes: normalize and observe replacement SVGs on every comparison redraw and series visibility change; validate geometry directly after interactions, without a reload. Resume Phase 3 after validation. No scoring or visual-system changes.

#262 merged at `6f93c61`; all eight jobs passed in CI 48881872020, with all five analytical fingerprints unchanged and new comparison redraw geometry checks passing. Manual rendered confirmation remains open. Resume Phase 3 with extraction of player comparison data preparation and reference-difference formulas into analytics.js. Preserve formatting, native units, rounding and reference direction; add sampled both-period pair/triple tests and a sixth digest baseline. Follow with an architectural review to identify remaining high-value consolidation opportunities before Phase 4. No scoring or visual-system changes.

#263 merged at `d8dd831`; all eight jobs passed in CI 48882820830. Five fingerprints matched; player comparison baseline `77033001a75033c931f080abeaf8ae30268e6024c4a39e03f334fe5e532a107c` established.

### Architectural review — next priorities

1. Extract the remaining dashboard eligibility, leaderboard, leader selection and top-ten sorting logic into analytics.js, leaving display and state in dashboard.js. Code/test head `02bc3b1` of #264 passed all eight jobs in CI 48884070800, with six prior digests unchanged and dashboard baseline `419d2e3e432135641683fd4c5f215d18a694e8e1af40a471667202eff2c6f8fb`. Final documentation head `5cf57ca` passed all eight jobs in CI 48884800625 with all seven fingerprints unchanged; #264 merged at `3be3d4a`.
2. Strengthen analytical regression enforcement: compare fingerprints automatically using identical inputs; do not make legitimate workbook updates fail a fixed historical fingerprint. Investigate implementation and CI trust boundaries before changing gates.
3. Review CSS cascade using parser-based rule/context inventory and computed-style parity across themes and viewports. Exact textual repetitions are candidates only; media scope and intervening declarations may change meaning. No bulk deletion or file splitting for its own sake.
4. Review remaining app.js page renderers, shared chart/interaction lifecycle and dependency boundaries. Extract only cohesive units with measurable maintainability benefits and equivalent behavior; retain manual visual/accessibility backlog. Proceed to Phase 4 when high-value consolidation is complete or explicitly deferred.

### Analytical parity enforcement — proposed

Implement same-input parity in the existing read-only pull-request preflight: run the target commit's validator with both versions of analytics.js and the same regenerated data.js. Require the seven established fingerprint names and equality of all target-emitted digests; preserve the proposed validator as a separate check. Self-test data updates and regression detection. Manual dispatch has no target comparison; intentional methodology changes need an explicit agreed migration. Keep CSS cascade review as the next architectural task after successful validation.

#265 merged at `ec1c12d`; all eight jobs passed in CI 48885473534, including the gate self-test and all seven same-input analytical digests. Next CSS consolidation: remove four earlier identical top-level rules while retaining their later copies. Add opt-in CSSOM sequence and route/theme computed-style/geometry checks across all five browser projects, enabled by `refactor/css-parity-` branches. Leave nested conditional rules for separate review. No visual or scoring changes; resume remaining architecture review after validation.

#266 initial CI 48886818957 passed preflight, Chromium desktop/tablet/mobile and runtime; Firefox/WebKit CSS parity measurements failed on closed Appearance disclosure layout after live stylesheet replacement. Correct test lifecycle with fresh matched documents, identical stylesheet request handling, full existing node/property/geometry comparisons, and extra open Appearance checks in both themes. Keep the four CSS removals unchanged. Revalidate before merge; nested consolidation remains deferred.

#266 second CI 48887901720 passed six of eight jobs (preflight, three Chromium projects, WebKit, runtime); Firefox CSS parity failed on a single closed Appearance summary hover-color difference in light Dashboard, causing the aggregate failure. Normalize foreground and pointer state explicitly in both documents and assert neutral hover before snapshot; retain all 90 planned route/theme/browser states and existing tolerances. No stylesheet changes. Revalidate before merge.

#266 merged at `40e3fa8`; all eight jobs passed in CI 48889399214, seven analytical fingerprints unchanged, four root CSS rules verified removed and 90 route/theme/browser states (85,130 element observations) matched on measured properties and geometry. Next remove two earlier exact duplicates in matching max-width:680px media contexts; extend CSSOM proof to preserve ordered media boundaries and identical condition chains, with positive and negative structural fixtures. No cross-breakpoint deduplication or visual changes. After this focused PR, reassess remaining rendering and interaction boundaries rather than pursue speculative CSS cleanup.

#267 merged at `602f4cf`; all eight jobs passed in CI 48890320704, with seven analytical fingerprints unchanged and two matching-media CSS duplicates verified removed. All 90 CSS parity states (85,130 element observations) matched. Conclude duplicate-focused CSS consolidation; retain complex cross-breakpoint declarations. Next extract the cohesive chart tooltip and responsive layout lifecycle into chart-ui.js with explicit application-root initialization, unchanged listener order and existing redraw timing; integrate the versioned asset into validation and deployment. Verify tooltip persistence across comparison redraws and all existing chart geometry/runtime gates. Review remaining page-specific boundaries before Phase 4; manual visual/accessibility checks remain outstanding.

#268 merged at `6ac0ecd`; all eight jobs passed in CI 48891532123 and seven analytical fingerprints matched. Next extract the cohesive Events workspace (overview, detail and independent event state) into events.js; retain generic pagination, sorting and route orchestration in app.js. Preserve existing function bodies, initial state and call-time dependencies. Integrate the new versioned asset in deployment and validation, with explicit event state isolation/revisit regression coverage. Review Players/Signals boundaries subsequently; avoid further splitting merely for file-size reduction.

#269 merged at `d5c22ce`; all eight jobs passed in CI 48892631260 and seven analytical fingerprints matched. Next extract the Players workspace (directory, profile and independent state) into players.js, retaining cross-workspace assessment caches/adapters, classification/radar labels, shared pagination and routing. Preserve initial state and existing rendering; initialize requirement lookup maps from already-loaded workbook data. Integrate versioned asset in deployment and validation, with explicit per-player assessment-period isolation/revisit regression coverage. Signals workspace and final architecture review remain before Phase 4; manual visual/accessibility checks remain outstanding.

#270 merged at `e52bbf3`; all eight jobs passed in CI 48893542383 and seven analytical fingerprints matched. Extract the Signals workspace (attention centre, signal matrix and independent review state) into signals.js, preserving shared assessment presentation and route orchestration. Include versioned asset in deployment and validation, with explicit independent attention/matrix state navigation coverage. After successful validation, conclude the planned page-specific extractions and review remaining dependency boundaries, deployment/runtime evidence and deferred manual checks before beginning Phase 4. Do not equate redistributed source code with reduced network payload or improved runtime.
