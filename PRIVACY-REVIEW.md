# Privacy and legal review · Release checklist

Status: draft, 13 December 2026. Not legal advice, not a completed compliance assessment. Do not put personal contact details, private qualification evidence, or individual requests in this public checklist. The operator/controller must approve the actual notices and procedures before release.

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
- Perform deployed browser/network audit in fresh and returning sessions. Source review: am-appearance localStorage and playerPage sessionStorage, no identified app-set cookies, analytics or remote fonts. PR #317 adds optional am-language localStorage only when the visitor requests remembrance; otherwise the selected language remains in memory and, for cross-document navigation, a same-origin lang query parameter. Review the initial stored-preference read, explicit opt-in/removal and temporary URL disclosure under the actual deployed behavior. No translation-provider network requests. Minimize storage; consider replacing session pagination with memory and making persistent appearance remembrance explicit. Document any necessary storage under §25(2) TDDDG; consent before any non-exempt access. Do not introduce tracking or consent platform without review. Visitor consent cannot authorize publication of other players' data.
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
2. Minimize storage, verify actual deployed requests/storage and implement
   opt-in appearance remembrance; replace pagination storage if feasible.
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
