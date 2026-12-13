# Privacy and legal review · Release checklist

Status: draft, 13 December 2026. Not legal advice, not a completed compliance assessment. Do not put personal contact details, private qualification evidence, or individual requests in this public checklist. The operator/controller must approve the actual notices and procedures before release.

## Confirmed working requirements (13 December 2026)

- Individually operated, non-commercial German project; public informational kingdom analytics, without login, advertising or visitor tracking.
- Joint determination of player-data processing by two controllers based in Germany; designate the operator as primary rights contact. Formal Article 26 arrangement and public essence remain required.
- Existing individual player notifications are reported, but their contents and coverage have not been verified. Identity information has mixed sources; do not describe all data as publicly available in-game information.
- No current automated consequential decisions. Age of players is unknown; known minors' identifiable evaluations excluded by default pending assessment.
- Public sharing and historical analytics are requirements, subject to necessity, balancing, periodic identifiable retention review and individual rights.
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
does not by itself approve the notices. The English privacy draft describes
controllers in Germany and Argentina, while this checklist's working
requirements say both are based in Germany. Reconcile this factual
inconsistency before release; do not guess the competent authority or
international-transfer arrangement. Confirm the actual processing basis,
controller arrangement, notices/rights process, retention criteria and
hosting/storage assessment together, then review the five corresponding
final texts. Do not remove the deployment gate simply to meet a deadline.
