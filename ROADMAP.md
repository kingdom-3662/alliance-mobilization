# Development roadmap · Alliance Mobilization

Approved direction: 11 December 2026. Baseline: main `ca0fc2e` (merged #233), fourth provisional audit 9.6/10. This roadmap owns future work; AUDIT owns dated findings and verified evidence, DESIGN owns visual standards, METHODOLOGY owns calculation rules, README owns current functionality and operations.

## Development cycle

| Phase | Status | Exit criteria |
| --- | --- | --- |
| 1. Visual quality assurance | In progress | Review canonical routes, populated comparisons, both themes, desktop/tablet/mobile and generated previews; log concrete issues with evidence; validate focused fixes. |
| 2. Accessibility and interaction | Planned | Review incomplete axe findings; verify contrast, keyboard focus, zoom, touch and assistive technology; distinguish physical-device checks from emulation. |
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

| V07 | Light overview montages from CI 48830704203, empty Compare on tablet/mobile | Visible H1 focus outline in neutral route evidence, unlike newly added comparison captures. | Use one neutral capture helper for original and added light states, verify focus cleared and scroll at top; keep interaction assertions. Not established as production defect. |

Remaining: detailed review of other pages, dark appearance, tablet and Firefox, other comparison states, preview images and interaction states. Archive retrieval does not mean every screenshot was inspected. Physical devices and real Discord preview verification remain separate manual tasks.

## Working agreements

Small focused PRs; validate before merge; preserve both appearances, responsive and sharing behavior; update relevant documentation; do not alter scoring without explicit agreement; do not relax tests to obtain a green build. Every finding needs a route, state, viewport/theme, evidence and acceptance criterion. No automatic increase of audit score.
