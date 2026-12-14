# Website audit and improvement record

## Current status

14 December 2026, deployed main `79ad44dd` (PR #384). [Validation run](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/49386847950): eight required jobs passed. [Deployment](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/49392038310), [delivery](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/49392342843) and [browser privacy](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/49392343065) passed.

| Area | Verified baseline | Remaining action |
| --- | --- | --- |
| Data | 10 events, 323 recorded profiles, 1,330 individual results, 2,812,940 points; event/player totals reconcile, no duplicate assessment IDs | Original screenshot and private evidence verification remains separate |
| Identity | 325 assessments (204 current, 100 unqualified, 21 historical); two current without results | Preserve uncertainty and review actual evidence |
| Visual | F8 and Adaptive T reviewed in actual CI captures | Targeted relation typography, mobile Compare and long translations |
| Accessibility | 110 baseline route/browser/theme scans, no confirmed axe violation rules | Incomplete contrast observations; actual device/AT/user tasks |
| Delivery | 12 measured resources HTTP success, gzip and conditional caching; validated data checksum matches production | Measure on real networks/devices |
| Runtime | Three local desktop CLS samples 0.105/0.004/0.004; mobile zero | Attribute layout shifts and verify new baseline |
| Localization | 823 keys per locale, no missing/empty keys | Native-language review, especially legal wording |
| Privacy | Latest isolated deployed Chromium scenario passed | Public source exposure, field-specific legal assessment, hosting/transfer/log retention, private operational evidence |
| Maintainability | Shared analytical engine; repeated profile CSS overrides and dated docs | Consolidate known overrides and current guidance |

## PR #385 — consolidated quality package

Implements the approved UX refinements, compact localized Back (full accessible destination), mobile Compare visual sheet with one native input/listbox, relationship label hierarchy and contextual help, targeted contrast/keyboard/touch checks, bounded cold-layout-shift attribution, startup shell space reservation and targeted CSS cleanup. Documentation is reorganized around current authority; prior audit and roadmap remain available via immutable links. The privacy probe uses the existing bounded CI installer.

No changes to raw data, release projections, analytics, scoring, identity qualification, repository visibility, hosting or legal notice content. Private source separation, legal assessment, real-device and native-language acceptance remain open. First execution is CI; review results and actual captures before merge. See [quality and privacy plan](QUALITY-AND-PRIVACY-PLAN.md).

## Historical scored assessments — newest first

[Complete audit record through PR #384](https://github.com/kingdom-3662/alliance-mobilization/blob/79ad44dd48832bceedc786a4ddbc966bcc55a4d5/AUDIT.md), including historical scoring and evidence. The latest qualitative audit estimate (87/100) is provisional, not a compliance or external certification.

### Fifth assessment — 12 December 2026 post-rollout provisional

[Original fifth assessment](https://github.com/kingdom-3662/alliance-mobilization/blob/79ad44dd48832bceedc786a4ddbc966bcc55a4d5/AUDIT.md#fifth-assessment--12-december-2026-post-rollout-provisional).

### Manual acceptance — first supporting evidence 12 December 2026

[Original first supporting evidence](https://github.com/kingdom-3662/alliance-mobilization/blob/79ad44dd48832bceedc786a4ddbc966bcc55a4d5/AUDIT.md#manual-acceptance--first-supporting-evidence-12-december-2026). Current manual protocol: [ROADMAP](ROADMAP.md#manual-acceptance-protocol).
