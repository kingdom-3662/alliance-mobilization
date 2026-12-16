# Development roadmap · Alliance Mobilization

**Current baseline: 15 December 2026.** Initial minimized AM cutover and mobile Search-results corrections are deployed. Recurring private delivery is active, with explicit per-candidate approval. All eight public quality gates remain mandatory. Legal and operational evidence remains open; publication is not certification.

## Current priorities

- Operate the first real recurring AM update using the existing private workbook, validation and manual delivery procedure; verify write permissions, release outcome and actual runner-minute consumption.
- Initial KvK workbook import is validated privately. Preserve separate Total Campaign and Passes & KL populations; no public KvK module or monthly roster automation is yet approved.
- Retire obsolete source tooling and migration copies; keep current operational documentation authoritative. Preserve approved methodology, identity boundaries, stable links and the existing design system. Avoid broad refactors without demonstrated need.
- Physical-device, assistive-technology and native-language acceptance, historical exposure and unresolved privacy evidence remain open. See [AUDIT](AUDIT.md) and [QUALITY-AND-PRIVACY-PLAN](QUALITY-AND-PRIVACY-PLAN.md).

## Kingdom 3662 Performance Hub — future architecture, 14 December 2026

**Planning direction only.** Complete and stabilize the AM release first. Do not implement the future hub as part of the current rollout. This section preserves the architectural discussion independently of chat history.

### Architecture and decision criteria

- Preserve the existing responsive, accessible, five-language public UI, design system, analytical contracts, stable assessment IDs, sharing links and release validation. AM, KvK and kingdom development can evolve as distinct analytical domains; do not combine fundamentally different measures into one Overall score by default.
- File-based imports and static hosting remain sufficient for periodic reporting. Relational complexity, dated ownership/operation history and auditability are the reasons to consider a database, not current record volume.
- For a controlled single-writer import/processing pipeline, evaluate private SQLite with reproducible exports to GitHub Pages. For a shared authenticated administration portal, evaluate Django with PostgreSQL first: built-in authentication, permissions, migrations, administration and transactional writes. FastAPI with a custom portal is an alternative if API-centric workflows justify the additional interface work. No stack, hosting provider or budget is committed before requirements and source review.
- Keep the public site static initially. A private relational data platform and authenticated administrative service can generate explicitly approved, versioned static exports; the public website need not have direct database or private API access. Consider a dynamic public backend only if justified by live data, accounts, protected content or latency.
- Shared relational model: players/operators, physical characters, name observations, ownership and role periods, individual/joint operation periods, membership observations, events and source snapshots, raw AM results, KvK observations and interval results, qualification evidence, versioned assessment identities and methodology, publication snapshots and audit events. Enforce temporal and relational integrity. Character accumulated counters do not automatically belong to the current operator; derive interval performance only where attribution is supported. Preserve unresolved evidence rather than infer identity from a name.
- Separate raw imports, qualified private data, calculated analytical views and minimal approved public exports. Later split the public monolithic data payload by domain and load only what a route needs. A database must not be copied to the public repository. Review remaining public Git history exposure before any further migration; private evidence, governor IDs, requests and credentials belong in controlled storage.

### Administration workspace

Prioritize data imports (Excel/KvK exports, schema checks, duplicate detection, preview), identity management (names and physical characters), ownership/role/operation periods, qualification queue, event/requirement settings, versioned methodology, scoring-impact review, publication/rollback, audit log, administrators/reviewers and privacy requests. Reuse the public design vocabulary with an operational layout. Administrators edit source or qualified relationships, not calculated scores. Require authenticated least-privilege roles, recorded author/time/reason/evidence, draft vs published states, transactional validation, explicit approval, protected audit history, secure backups and recovery tests.

Data releases should no longer need ordinary software PRs: upload -> validate -> review conflicts -> preview data and scoring differences -> approve -> controlled export/deploy -> verify. Git and CI remain for software changes and reproducible release checks. No automatically inferred transfers, no silent merging of ambiguous identities, no direct exposure of the database or private evidence, no automatic consequential community decisions. Determine controller responsibilities, lawful basis, retention and access arrangements before expanding private or public processing.

### Proposed sequence

1. Stabilize approved AM and its manually authorized recurring import and delivery path.
2. Review actual KvK and kingdom source formats, cadence, metrics, access, attribution rules and user tasks; design the relational schema and migration/rollback plan.
3. Build a minimal private data platform, import engine and priority administration workflows. Evaluate SQLite versus PostgreSQL using concrete concurrent-write, hosting and access requirements; prefer Django/PostgreSQL if multi-admin operation is required from day one. Prove historical AM parity and stable IDs before migration.
4. Implement independent KvK analytics and kingdom development, then integrate them into the Performance Hub with a common identity foundation and existing public UX.
5. Expand administration and hosting only as operational requirements justify. No permanent infrastructure commitment until costs, security, backups, maintenance ownership and privacy are reviewed.

## Outstanding manual verification

Physical devices, actual assistive technology, user task observations, contrast of complex/overlapping marks and field performance remain open. See [current audit](AUDIT.md#current-status--15-december-2026).

### Manual acceptance protocol

**Run preparation.** Use the [live website](https://kingdom-3662.github.io/alliance-mobilization/). Record the date, actual served asset version (from the versioned stylesheet/script URLs), selected event/player identifiers or anonymized fixture references, browser/OS and versions, physical device or emulation, CSS viewport, zoom, appearance, input method, assistive technology and version where applicable. Keep the same data/fixture selections when comparing observations; note any deployment or workbook change. Test read-only navigation and ordinary controls; do not make real leadership decisions or edit the workbook as part of testing. Capture screenshots or short recordings only where useful and redact player-identifying details before sharing outside the authorized team.

Use the following suggested minimum coverage, adjusted to available equipment. An unavailable configuration is **Blocked**, not Pass. An emulated substitute may provide separate evidence but does not close a physical-device task.

| Configuration | Coverage |
| --- | --- |
| Desktop Chromium and Firefox | Both appearances; pointer, keyboard-only, full tables and populated comparisons; real browser zoom at 200% and 400% on a viewport starting at least 1280 CSS px wide. |
| Physical iPhone / Safari | Light and dark, portrait and landscape, touch scrolling, appearance and navigation controls, charts and share links; VoiceOver in a separate run. |
| Physical Android / Chrome | Light and dark, portrait and landscape, touch, scroll and return navigation; include an independently recorded TalkBack run if available. |
| Desktop NVDA / Firefox or Chromium | Keyboard-only navigation and announcements with actual screen reader enabled. Record browser and reader pairing. |
| Tablet / narrow layout | Full and compact tables at approximately 768px and 390px, including intermediate horizontal positions. Record whether physical or emulated. |
| Discord desktop/mobile client | Actual pasted links and their fetched previews; compare generated share pages with the destination that opens. |

#### A — Visual, interaction and accessibility tasks

| ID | Task | Acceptance observation |
| --- | --- | --- |
| A01 | Traverse Dashboard, Events, event detail, Players, player profile, Signals, empty Compare, two/three-player and two/three-event Compare. Switch light/dark and inspect expanded Name history and both event-detail disclosures, expanded Compare analysis, long tooltips and empty/unavailable states. | No clipped or overlapping essential text, hidden actions, conflicting visual hierarchy or unexplained color roles. Check full-size details, not only overview thumbnails. |
| A02 | On each supported table, switch compact/full, scroll from start through intermediate positions to end, sort, search/filter, paginate and follow a player link then return. Include Signals, directory, event results, profile history and Compare evidence tables. | Relevant columns and headers remain readable when brought into view; sticky identity does not obscure focused content; no whole-page horizontal overflow outside intended scroll regions; return preserves documented state. |
| A03 | Use Tab/Shift+Tab from navigation through search, filters, table regions, summaries and chart controls. Open/close native disclosures with keyboard; inspect focus after route changes, sorting and pagination. | Logical focus order, no traps, visible focus, focused targets not obscured by sticky headers, meaningful accessible names and stable state. |
| A04 | On overflowing methodology help, reach it by keyboard; use Page Down/Up, Home/End, Escape and reopen. Repeat pointer hover/move into help and touch tap/scroll/dismiss on real phones. | Entire explanation reachable; focus retained for keyboard scrolling, page not accidentally scrolled, no premature dismissal, reopen starts at top. Ordinary chart tooltip behavior remains usable. |
| A05 | Use actual browser zoom at 200% and 400%; navigate, change filters, open help and disclosures and operate table regions. Repeat physical-device orientation changes and larger system text where supported. | Essential controls and content remain operable and readable without unnecessary two-dimensional page scrolling; intentional data-table scrolling is permitted. Record actual CSS viewport; 320px emulation is complementary only. |
| A06 | Inspect all charts at normal size and zoom: text against actual backgrounds, focus indications, adjacent and crossing radar marks, marker shapes, zero/unavailable distinctions, and hover/selected states. Start with axe incomplete SVG/pseudo-element/overlap targets. | Distinguishable essential marks and values without relying on color alone. Record actual contrast pairs, surfaces and measurement method when feasible; normal text target 4.5:1, essential graphics 3:1. Complex backgrounds, gradients or intersecting shapes not resolved by a measurement remain explicitly unresolved. |
| A07 | With VoiceOver and NVDA, find a player by current/former name, navigate headings, change period, sort a table, open/close help, inspect chart/radar values, compare two subjects and return. | Screen reader announces meaningful controls, states, headings and chart values; actions are achievable without sight or pointer. Record exact announcements and navigation failures. Test with actual reader, not just accessible-name assertions. |
| A08 | On real phones, open hamburger and appearance controls, tap chart targets, scroll tables, copy/share a comparison, return via Back. | Touch targets are usable; no accidental route changes from first preview taps; scrolling, selection and back behavior match the interaction contract. |
| A09 | Copy page links for Dashboard, Events, Players, Signals, event detail, player profile, and two/three-subject Compare. Paste into an actual Discord test channel and open each preview. | Preview title/branding identify the intended route and the link opens the correct subject(s), period and comparison mode where encoded. Record client, timestamp, URL, preview and destination; cached stale embeds are separately identified, not presumed fixed. |
| A10 | Observe deployed site on available real networks/devices, cold and warm visits and representative route changes; use browser tools where possible. | Record actual conditions, resource delivery, responsiveness and comparable timings; identify reproducible regressions. Keep HTTP probe, controlled lab data and field observations separate. Do not infer field Core Web Vitals from CI or a single visit. |

#### B — Uncoached analytical comprehension

Recruit a small initial sample, suggested three governors and two leadership members if available, with different familiarity levels. This is exploratory usability evidence, not a statistically representative survey. Use the existing interface and realistic recorded examples. Ask the prompt as written, without showing the answer key or explaining the navigation; allow normal in-site help. Observe first choice, completion, explanation in the participant's own words, hesitation, mistaken interpretations and whether assistance was required. Use anonymous participant codes. Do not collect sensitive personal information or use results to judge actual player performance.

| ID / audience | Participant prompt | Facilitator-only expected understanding |
| --- | --- | --- |
| B01 · Governor | Find your selected example player, switch to Last 3 events and explain which events the assessment considers. Why might the rating be missing? | Fixed latest three recorded alliance events, not last three participations; at least three historical eligible results and two within the fixed window, with comparable metrics. Not rated is insufficient evidence, not a low score. |
| B02 · Governor | Explain Overall, attainment and classification for the example profile. Can an attainment above 100% be valid? | Overall is the equally weighted normalized six-metric score; absolute average requirement attainment is uncapped; classification is expectation-first, not an Overall band. |
| B03 · Governor / leader | A contribution metric remains at a displayed 100 score while its signal improves. Explain how that is possible using the site help. | Display cap and uncapped normalized metric change differ; the aggregate signal is not a difference of displayed Overall scores. Use the documented 150%→180% benchmark example (100→100 displayed, +20 pp uncapped metric delta) only after the task if clarification is needed. |
| B04 · Leader | Use the attention centre to choose whom to recognize, monitor or support, then explain why some players appear in neither action group. | Recent classification and comparable signal jointly determine action groups. Stable and unavailable are separate exclusions; neither establishes no support needed. Review context before action; no automatic penalty. |
| B05 · Leader | Compare two recorded events. Explain what active scoring share, requirement met and requirement attainment each mean. Can the chart establish who belonged to the alliance? | Valid-point-row shares and uncapped mean attainment have distinct denominators/meaning; recorded account rows do not establish verified membership. Per-metric native units, no composite event rating. |
| B06 · Governor / leader | Compare two or three players in the recent period, hide one series, swap the reference/selection and share the comparison. Explain what changed. | Same fixed alliance window, each player's own eligible results; hiding changes plotted visibility, not assessments; swapping changes reference assignment, not underlying scores. Shared destination preserves encoded selection/period. |

#### Evidence, triage and exit criteria

Every attempted task gets one dated result, not a generic checked box. Suggested recording template:

| Run / task ID | Environment + served version | Fixture / route | Expected vs actual (include participant explanation for B tasks) | Result | Severity / issue | Evidence / retest |
| --- | --- | --- | --- | --- | --- | --- |
| _Not run_ | — | — | — | Not run | — | — |

Allowed results: **Pass** (observed independently), **Fail** (specific deviation), **Blocked** (missing equipment/access/data), **Not run**. Assisted human completion must be identified and not counted as independent success. A deferred item needs explicit owner, reason, scope and revisit criterion; it is not a pass. Group repeated failures by actual cause, distinguish unexplained axe observations from confirmed defects, and do not inflate defect counts.

- Critical: impossible core task, inaccessible essential control, lost/corrupt results or materially misleading interpretation. High: significant barrier to a core task with a workaround. Medium/low: localized usability or visual defect with task still achievable. Record rationale and affected contexts.
- Fix reproducible critical/high findings before claiming manual acceptance; retest in the affected real configuration and preserve automated gates. Record lower-priority defects and explicit deferrals. Do not adjust scoring, ownership or membership methodology through a QA fix without agreement.
- Exit requires evidence for the agreed configuration/task matrix, no unresolved critical/high findings in the claimed scope, and explicit acceptance or deferral of residual limitations. Reassess the existing eight audit criteria only from recorded evidence; retain the provisional score until then. No WCAG conformance claim follows from this exploratory protocol alone.

All A01–A10 and B01–B06 remain open as formal manual acceptance tasks. First [supporting artifact and production observations](AUDIT.md#manual-acceptance--first-supporting-evidence-12-december-2026) cover portions of A01, A09 and A10; no task has been accepted in full. Next prioritize actual-device, keyboard/zoom, screen-reader and Discord-client checks and uncoached governor/leadership tasks in the available environments. Continue normal data/deployment/analytical regression gates. Prioritize observed defects over expanding the automated suite indefinitely.

## Historical record

The full prior roadmap, including every previous milestone and decision, is preserved at [the exact PR #384 revision](https://github.com/kingdom-3662/alliance-mobilization/blob/79ad44dd48832bceedc786a4ddbc966bcc55a4d5/ROADMAP.md). Earlier release instructions are historical, not current work. New milestones and decisions belong here; evidence goes in AUDIT, definitions in METHODOLOGY and visual contracts in DESIGN.
