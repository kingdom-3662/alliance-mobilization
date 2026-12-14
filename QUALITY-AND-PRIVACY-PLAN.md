# Quality, privacy and source separation plan

Current baseline: PR #384 / 14 December 2026. This is an implementation and verification checklist, not a legal opinion, proof of compliance or a new publication authorization.

## Quality release gates

| Work | Acceptance | Status at PR creation |
| --- | --- | --- |
| Visual polish | Actual screenshots for Fireball/Symphony, ordinary/secondary/farm/joint/unqualified profiles and mobile Compare both appearances, 320px and wider | Implementation committed; CI first execution |
| Accessibility | Existing axe baseline and computed contrast remain; new identity/footer/picker contrast, contextual help keyboard/touch, non-overlapping targets and exact accessible names | CI first execution; complex chart/background observations and real AT remain open |
| Runtime | Compare local cold samples and inspect bounded layout-shift source geometry; keep 0.1 reference, no arbitrary permanent content heights | New attribution and shell reservation; effect unverified |
| Localization | Catalog parity, placeholders, regenerated bundle, five-locale layout; preserve English slogan and raw Unicode names | Technical checks pending; native review open |
| Maintainability | Remove only superseded header dimensions, preserve all parity and route tests, authoritative current docs | Implementation committed; broader CSS/JS modularization remains evidence-driven |
| Analytics | Same-input analytical fingerprints, unchanged workbook and projections; append-only contract | Required CI; no score changes |
| Production | Versioned assets and data checksum, both legal routes, browser privacy probe | Run after validated merge |

## Private data separation — controlled implementation sequence

1. **Inventory and contain:** identify public workbooks, raw/reference snapshots, identity sources, release manifests, Git history, artifacts, forks and access paths. Record exposure and risk privately; assess any required remediation/notification with the controllers. Do not assume deleting a current file removes historical copies. Do not add new source data before review.
2. **Approve requirements:** controllers document per-activity lawful basis, necessity, data minimization, linkage/transfer field decisions, retention, minor/rights suppression, notification evidence, host terms/roles, international transfer safeguards and actual log-retention criteria. Confirm contact delivery. Keep private operational evidence outside public Git.
3. **Prepare private repository or controlled database:** least-privilege owner/reviewer roles, protected credentials, audit logs, backups and recovery, validated imports and immutable versioned source snapshots; use the existing roadmap's private SQLite or Django/PostgreSQL evaluation only after requirements. No database or private API exposed to Pages.
4. **Create versioned minimized export:** explicit field allowlist, private identifiers and source evidence rejected, approved stable assessment keys, reviewed historical boundaries, exact names where approved, suppression applied at source and export. Reproduce current analytical fingerprints and ten-event snapshot before importing any new data. Keep public assets and source/evidence access separate.
5. **Dry-run private build:** compare public data and scoring fingerprints, validate both themes and five languages, test direct legal links, metadata and share pages, inspect build artifacts and network requests for disallowed fields. Preserve deployment reproducibility and approval chain. Use private artifact storage for private intermediates.
6. **Approve and cut over:** controllers approve specific export and repository/hosting migration after successful dry run; explicitly authorize any visibility or history changes separately. Record a rollback release that also respects suppression, retention and current approvals; rollback must not republish excluded information. Verify actual Pages assets and privacy after deployment.
7. **Ongoing operations:** private review queue, dated evidence and identity conflicts, access reviews, rights workflow, annual retention review, backup restore test, incident response, data release audit and later independent KvK integration.

No migration, account/visibility change, data deletion, new disclosure or history rewrite is included in this PR. No private source, actual legal evidence or secret values are required for its technical CI. User/controller approval and private verified evidence are required before the cutover. 

## Outstanding human acceptance

Follow [manual acceptance protocol](ROADMAP.md#manual-acceptance-protocol) on physical devices, actual screen readers, real Discord clients and representative tasks. Record unresolved contrast pairs separately from confirmed violations. Lab CLS is not field CWV. Native speakers must review the five languages; legal professionals/controllers must resolve substantive legal facts and requirements. Do not mark any of these complete based only on green CI.
