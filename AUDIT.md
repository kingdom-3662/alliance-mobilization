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
