# Quality, privacy and source separation plan

**Current status — 15 December 2026.** The initial source separation and approved minimized AM cutover (PR #391) are deployed. Manual recurring AM delivery is active; the first real future update has not yet been delivered. The original implementation checklist is preserved in the [historical plan](https://github.com/kingdom-3662/alliance-mobilization/blob/18a4e8a5458cf69146c256b3dbb80f85ea8d7eef/QUALITY-AND-PRIVACY-PLAN.md). This document is a verification checklist, not legal certification or authorization for new publication.

## Quality release gates

| Area | Current requirement / evidence |
| --- | --- |
| Source and data preflight | Validate committed approved projection, analytical parity and share output; raw source processing is private. |
| Browser and runtime | Preserve desktop, tablet, mobile, Firefox, WebKit and serial runtime checks, plus preflight and aggregate gate (eight jobs). PR #393 passed all eight and deployed. |
| Visual and accessibility | Retain keyboard focus, touch behavior, contrast, responsive controls and five-language layout; actual device and assistive-technology review remains open. |
| Runtime and delivery | Preserve local performance checks, production asset-version/checksum and legal-route verification; lab measurements are not field CWV. |
| Localization | Preserve catalog/placeholder checks and generated bundle; native review, especially legal wording, remains open. |
| Maintainability | Remove obsolete duplication only; no unnecessary architecture or blanket CSS/test rewrite. |

## Private data separation — current operation

1. Source inputs were backed up privately, checked against original bytes and removed from public main. Historical copies and artifacts require separate exposure assessment; no history rewrite or deletion was authorized.
2. Initial minimized AM candidate passed the approved technical field, analytical, share and browser review, was explicitly approved by the controllers as reported by the operator, and deployed. Future candidates require separate review and approval; no new publication scope is implied.
3. Routine workbook-only private AM PRs receive combined intake/desktop validation. After review and merge, manual checksum-bound delivery opens a public data-only PR; never publish an unapproved candidate or directly write public main. All eight public gates must pass before merge and deployment.
4. Initial KvK source intake is validated privately. Public KvK analytics, recurring KvK delivery and monthly roster onboarding remain separate scopes.
5. Maintain restricted case records, field necessity, rights/minor suppression, annual retention review, notification evidence, access and recovery controls, and suppression-aware rollback. Confirm applicable hosting, processor/transfer and log-retention arrangements. Preserve previous deployment if a release fails; never restore excluded information merely to preserve old scores.

## Outstanding human acceptance

Follow the [manual acceptance protocol](ROADMAP.md#manual-acceptance-protocol) on physical devices, actual screen readers, real Discord clients and representative tasks. Record unresolved contrast pairs separately from confirmed violations. Lab CLS is not field CWV. Native speakers must review the five languages; controllers and qualified legal professionals should address unresolved substantive requirements. Measure the first actual recurring delivery and Actions usage before further infrastructure changes. See [PRIVACY-REVIEW](PRIVACY-REVIEW.md) and [AUDIT](AUDIT.md#current-status--15-december-2026).
