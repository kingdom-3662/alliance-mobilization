# Privacy and legal review · Release checklist

**Current status — 15 December 2026.** Both five-language notices are published. The approved minimized AM dataset is deployed following public PR #391. Raw source workbooks, the identity register and the other backed-up source inputs were removed from the current public main branch; source processing and controlled review now take place privately. Earlier repository revisions and external copies may remain accessible. Historical exposure and any remediation remain separately reviewable. This is a technical status update, not a finding of legal compliance.

## Current outstanding evidence

- Retain the approved purposes, joint-controller allocation, annual identifiable-data retention review, known-minor and rights-request review, notification procedure, and explicit preference remembrance rules. Review each new candidate before publication; an earlier approval is not blanket authorization for future datasets.
- Confirm applicable hosting/processor terms, transfer safeguards and actual log-retention criteria; assess lawful basis, field-specific necessity, balancing, storage-access treatment, actual notice delivery and rights handling. Keep sensitive operational evidence privately; no contact values or individual case records in public Git.
- Assess historical Git/artifact exposure and any necessary remediation. Do not equate removal from main with erasure of history or copies. Confirm serviceable contact details and five-language notice wording with the controllers. Technical CI does not establish legal compliance.
- The current operational release boundary is described in [README](README.md) and [quality and privacy plan](QUALITY-AND-PRIVACY-PLAN.md). The latest documented browser privacy evidence is bounded to the tested scenario and date.

## Historical decision and verification records

The dated sections below are preserved as historical evidence. Statements referring to draft holds, pre-cutover public files, or unimplemented publication are not current instructions. Current policy and outstanding evidence above take precedence over obsolete implementation status.

## Confirmed working requirements (13 December 2026)

- Individually operated, non-commercial German project; public informational kingdom analytics, without login, advertising or visitor tracking.
- Joint determination of player-data processing by two controllers based in Germany; designate the operator as primary rights contact. Both controllers agreed to the responsibility allocation on 13 December 2026; record the arrangement and make its essence available.
- The controllers confirm individual notification covering public evaluations, proposed character-family relationships, transfers and historical retention; retain actual notice evidence privately. Identity information has mixed sources; do not describe all data as publicly available in-game information.
- No current automated consequential decisions. Age of players is unknown; known minors' identifiable evaluations excluded by default pending assessment.
- Public sharing and historical analytics are requirements, subject to necessity, balancing, at least annual identifiable retention review and individual rights.
- Private-source migration is deferred, not cancelled. Current notices must describe the actual public repository, data history and publication architecture. No new identity linkage publication is approved by this deferral.
- Assess existing exposure and any breach notification duties promptly, independently of the deferred migration.
- Keep the legal draft deployment gate until actual details, procedures and legal review are complete. No new infrastructure costs.

## Open release requirements

- Identify operator and controller, serviceable address, contact email, legal form/representative where applicable, country and competent supervisory authority. Assess §18 MStV and §5 DDG applicability. Verify independence statement.
- Establish purpose and legal basis for each processing activity: hosting, browser storage, correspondence, player event statistics, profiling/classification, internal identity qualification, and public identity publication. Assess necessity, reasonable expectations, risks including minors and less intrusive alternatives. Legitimate interest is a candidate, not an approved basis. Document balancing separately for internal administration and public release. Review Art. 22 and 35 applicability, not assume either.
- Document Art. 13/14 transparency, sources, categories, recipients, retention criteria, rights and actual player notification procedure. Implement private correction, objection, erasure and access request channel, identity verification and one-month response workflow with applicable exceptions.
- Review hosting contract, controller/processor roles, Art. 28 where applicable, security logs, retention and transfer safeguards. GitHub documents security IP logging, but its contract/role and applicable safeguards remain to be verified.
- Deployed browser/network audit passed for a fresh session, temporary preferences, explicit remembrance, reload and withdrawal. Pagination and default appearance are in page memory; optional am-language and am-appearance-remembered use localStorage when explicitly requested. Temporary language may travel through a same-origin lang query parameter for cross-document navigation. Review the legal treatment of the initial preference lookup and any required storage under §25 TDDDG. No cookies or third-party requests were observed in the tested Chromium scenario; this does not establish server-side retention or behavior in all sessions. Visitor consent cannot authorize publication of other players' data.
- Audit public source repository, Git history, releases/artifacts, data.js, metadata/share previews and public site. Original alliance-mobilization.xlsx, kvk-kingdom-stats.xlsx and kingdom-identity.json are publicly accessible in current repository; Pages allowlist does not make repository contents private. Plan private source/evidence repository and least-privilege build pipeline, approved public export, migration verification and any historical remediation. Do not claim prior copies/forks disappear. No repository visibility change or destructive history rewrite without explicit separate approval.
- Decide approved public fields and retention, including whether persistent IDs, player linkage, team membership, transfers and archived scores are necessary. Qualification does not equal publication consent. Do not extend public character-family data before approval.
- Complete and review all five English/German/Spanish/French/Polish language versions of legal.html and privacy.html with verified facts, remove draft markers only after approval and test direct links, language anchors, responsive layout, storage and production deployment. Current deployment safeguard intentionally blocks unfinished notices. Keep draft PR unmerged.

## Sources reviewed

- §25 TDDDG: https://www.gesetze-im-internet.de/ttdsg/__25.html
- §5 DDG: https://www.gesetze-im-internet.de/ddg/__5.html
- Media authority guidance: https://www.ma-hsh.de/aufsicht/impressumspflicht.html
- GDPR: https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/
- GitHub Pages: https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
- GitHub privacy statement: https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement

## Change control

Require review of any new third-party resource, browser storage, data linkage, telemetry or public export before approval. Add automated network/storage checks after the approved baseline is established. Update the notice and notify affected people when required. Revisit the necessity of consent management only when the actual processing changes.

## Website-only contact publication

Operator approved website-only publication and asked to assume supplied identities legally viable for drafting; legal validity and publication assessment remain unverified. Configure five Actions secrets: LEGAL_OPERATOR_NAME, LEGAL_OPERATOR_ADDRESS, LEGAL_JOINT_NAME, LEGAL_JOINT_ADDRESS, LEGAL_CONTACT_EMAIL. Enter actual values in GitHub settings, not source or PR comments. Renderer escapes HTML and writes only staged site files, rejects draft markers and incomplete configuration. Public deployment artifacts contain the rendered contacts by design; Git history does not. No secrets in PR validation. Never echo values. The remaining substantive legal review and draft gate still apply. Verify production artifact retention and deployed output before closing release.

## Release decision checkpoint

The footer and both legal documents are intentionally omitted by
scripts/stage-legal-pages.py while either draft marker remains. The contact
template mechanism is implemented; the previously supplied configuration
does not by itself approve the notices. The controller-location inconsistency is resolved: both are based in Germany, operator in Lower Saxony. The five revised privacy drafts reflect this. Do not infer the hosting transfer arrangement from the controllers' location. Confirm the actual processing basis,
controller arrangement, notices/rights process, retention criteria and
hosting/storage assessment together, then review the five corresponding
final texts. Do not remove the deployment gate simply to meet a deadline.

## Confirmed release decisions (13 December 2026)

All operating-policy answers supplied. Public event evaluation, recognition, support
and historical analysis are approved purposes. Both controllers agree to the allocation
in the revised notices. Notification scope confirmed, annual identifiable-data review
approved, rights procedure approved, known minors excluded pending individual
assessment, optional persistent preferences only on explicit request. Lower Saxony
is the operator's state. Proposed character-family export scope is approved **for
privacy review only**; scoring methodology approved subject to full impact review.
Final notice preparation approved, not final publication. No contact values or
individual cases in this file.

### Source-based review

- Lower Saxony complaint route: https://www.lfd.niedersachsen.de/beschwerde
- GitHub Pages documents visitor IP security logging:
  https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
- GitHub describes its international transfers and safeguards in
  https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement
  This is not proof of the particular contract or transfer coverage for this project.
- §25 TDDDG requires consent for storage/access unless an applicable exception
  applies; a temporary preference is not automatically exempt:
  https://www.gesetze-im-internet.de/ttdsg/__25.html
- GDPR Articles 5, 6, 12–14, 21, 22, 26, 28, 35, 44–49:
  https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/
- Legal notice: assess §18 MStV and §5 DDG against actual non-commercial
  content and operation; https://www.die-medienanstalten.de/aufgaben/aufsicht/impressumspflicht/
  and https://www.gesetze-im-internet.de/ddg/__5.html

### Remaining implementation/evidence gates, not another general questionnaire

1. Confirm actual GitHub plan/terms, data-protection arrangement where applicable,
   transfer safeguards and security log retention information; assess public
   repository exposure and necessity separately from the Pages display.
2. Technical storage minimization and the defined deployed browser scenario passed; review the legal treatment of initial preference lookup and any necessary storage.
3. Apply known-minor and rights-request suppression at both source and export;
   check raw public workbook and repository history, not just displayed cards.
4. Review the balancing assessment and actual notification evidence privately;
   confirm necessity for each public field. Do not publish the identity export
   until approved. Complete the scoring impact review before activation.
5. Approve the completed notices, validate contact placeholders and deployment,
   remove the draft gate only after the actual facts and procedures match the text.

### Storage implementation update

The candidate now uses page memory for pagination and appearance by default. A new am-appearance-remembered key is written only on explicit remembrance and removed on withdrawal; the old am-appearance key is ignored, not migrated. Language remembrance remains explicitly selectable. Legacy values are not automatically accessed or removed. Local regression checks cover choice, storage opt-in/withdrawal and reload. Deployed network/storage verification and assessment of initial preference reads remain required; source changes alone are not a consent-compliance certification.

## Final release technical checks

The main-only **Check legal contact configuration** workflow validates five nonblank secrets and basic email syntax independently of the legal draft gate. It writes no files, artifacts or secret values and does not verify identities, actual serviceable addresses, or delivery of email. PR tests use fictional data. A separate **Verify deployed browser privacy** workflow exercises fresh browsing and preference opt-in, persistence and withdrawal against public Pages in an isolated Chromium session, checking storage keys, cookies and third-party requests. It publishes only pass/fail, not screenshots, URLs or player information. This is bounded technical evidence, not proof of legal necessity, server-side retention or universal behavior. The draft gate remains until substantive review and final publication approval.

## Consolidated release checkpoint — 13 December 2026

- **Verified technical evidence:** PR #331 passed all eight validation jobs and merged; the main-only [legal configuration check](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/49138974400) succeeded, confirming five populated values and basic email syntax without disclosure. [Deployment](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/49138975728) succeeded. The first privacy audit failed before browser execution because the repository lacks an npm lockfile; PR #332 corrected the install command, passed all eight jobs and merged. The [corrected production audit](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/49139756584) succeeded. This is not a legal compliance determination.
- **Private operational evidence still required:** actual hosting agreement/role and applicable safeguards; field-specific balancing and existing exposure assessment; actual notification/rights evidence; verified suppression across source, public export and history; serviceable contacts and final five-language notice review. Record only non-sensitive completion status here. Do not publish operational case records.
- **Identity/scoring:** Option H and membership-aware presentation are implemented behind approval contracts. No public activation or scoring change until the current private workbook, event-scoped review matrix, approved field-level export and actual full scoring-impact report have been reviewed. See IDENTITY-WORKBOOK-MIGRATION.md for the private commands and inputs. Synthetic CI is not a substitute for private evidence.
- **Deferred work:** private-repository migration (draft #318) is not part of this release; the current public exposure remains a distinct assessment item. No visibility, history rewrite, deletion or new publication authorization is implied.
- **Release boundary:** keep both legal draft markers and the deployment gate until the substantive gates are satisfied and the final text is approved. No new questionnaire repeats the operating-policy answers already recorded above.


### R06 expanded relationship field scope — 13 December 2026

The operator approved all confirmed character names, including non-AM
characters, confirmed historical relationships and exact established dates,
with full coverage review. Confirmed transfer direction and other game-name
label are used only for documented transfers. Separate current ownership,
confirmed relationships with unknown current ownership, and historical
relationships. The public projection excludes private governor IDs, internal
owner references, source evidence, unqualified relationships and ambiguous
AM profile links. The operator previously confirmed notification/suppression
checks; operational evidence remains private. This is not a determination of
legal compliance. Legal notice publication and private-source migration remain
separate gates.

## Current published architecture and legal package — 14 December 2026

The hybrid release (#369), identity architecture (#371) and Characters & history UX (#372) have been merged after required CI passed. The privacy and legal drafts now describe the implemented assessment model, previous/current profiles, exact name histories, team and transfer context, and the difference between the minimized Pages projection and existing public repository contents. This factual update does not close substantive privacy requirements or approve publication.

Rechecked public references: GitHub Pages documentation confirms visitor IP logging for security; GitHub's general privacy statement describes retention by purpose/legal obligation and international transfers. Neither confirms the specific hosting arrangement or exact security-log retention of this project. §25 TDDDG remains relevant to storage/access; the legal treatment of the initial preference lookup must be assessed separately from the successful technical browser audit. Existing sources above remain the reference links.

### Final outstanding decisions/evidence (record completion privately)

| Requirement | Status / next action |
| --- | --- |
| Contact configuration | Five populated values and email syntax previously checked; confirm actual serviceable addresses, contact deliverability and operator's applicable notice duties. Do not copy secret values here. |
| Hosting and transfer | Confirm actual GitHub account terms/role, applicable agreement and transfer safeguards; establish retention criteria without inventing a duration. |
| Legal grounds and field necessity | Both controllers review documented balancing by processing activity, including global access, links/transfers and existing public repository/history exposure; consider alternatives, children, DPIA and Article 22. |
| Transparency and individual rights | Operating procedure and notification scope approved; retain actual notice evidence privately, verify timely handling and source/export suppression, assess public history/copies. |
| Preferences | Technical baseline previously passed; verify current deployed behavior and legal basis for storage/access. |
| Final five-language texts | Updated drafts ready for review, not final approved notices. Preserve draft markers and deployment gate. Confirm final wording, approval, then staged rendering and production verification. |

Private-source migration remains deferred, not waived. Do not conflate field publication approval or a green CI result with a final legal determination. No private evidence or contact values belong in this PR.


## Operator final approval — 14 December 2026

The operator explicitly confirmed that all legal decisions and the final notices are approved from their perspective and requested completion of the consolidated release following PR #376. This supersedes the earlier outstanding operator-approval status; do not repeat the operating-policy questionnaire. It does not independently establish legal compliance, hosting contract facts, delivery of contact email, private notification evidence, or completed suppression checks. Reconcile all five actual notice texts, avoid unsupported factual claims, keep contact values secret-only, and validate staging before enabling public pages. The separate private-source migration remains deferred. Record deployment and operational evidence only after verification.

### PR #377 implementation checkpoint
The physical name qualification is now integrated after the immutable hybrid scoring validation. Final operator approval is recorded; the hosting disclosures have been edited in all five languages to identify actual verification limitations instead of referring to the approval workflow. Draft markers remain while the field-specific legal basis and initial storage access treatment are not established. Do not equate operator approval with evidence of those facts.

## Publication request — 14 December 2026 (cleanup release candidate)

The operator explicitly requested publication of both five-language notices following recorded final approval. This candidate enables the existing production staging path, retains both-page draft rejection and secret-only contact rendering, and keeps noindex/nofollow. The notice reports the bounded 13 December deployed browser observation and describes the approved player notification procedure, without claiming verified individual delivery. Field-specific balancing, hosting contract/transfer/log-retention verification, initial preference access treatment, actual rights/notification evidence, existing public-source exposure and suppression remain open; the proposed player-data basis is not represented as a completed legal assessment. Publication of an interim transparency notice does not establish GDPR compliance or close the separate privacy migration. Production activation depends on required validation, configured contacts and a successful deployment; verify both direct routes, five languages and footer links after deployment. Earlier draft-hold entries record historical checkpoints, not the current operator publication instruction.


## Post-#384 current verification and migration preparation

Production deployment and delivery verification succeeded; [isolated deployed browser check](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/49392343065) passed, covering fresh browsing, temporary preferences, explicit remembrance and withdrawal, with no cookies or third-party network origins observed in that tested scenario. It does not establish server-side facts, the legal treatment of initial access or operational notification/suppression evidence. Both notices are published in five languages; source files remain public. The [controlled separation plan](QUALITY-AND-PRIVACY-PLAN.md) specifies private-source inventory, explicit export field approval, reproducibility, staging, access control, publication/rollback and separate historic exposure review. Do not include private evidence or contact values in this repository. No visibility change, destructive rewrite or migration is performed by #385.
