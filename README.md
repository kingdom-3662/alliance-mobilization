# Kingdom 3662 · Last of 300 Spartan

Alliance Mobilization statistics and performance intelligence for Rise of Kingdoms Kingdom 3662.

[Open the website](https://kingdom-3662.github.io/alliance-mobilization/)

The static site provides the Dashboard, Events, Players, Signals and Compare workspaces, accessible search, player and event sharing, five languages and light/dark appearance. The approved hybrid assessment methodology distinguishes performance contexts and ownership periods. See the dedicated reference documents rather than dated rollout notes for current rules.

## Production operation

The public repository is a **consumer of approved minimized data**, not a source workbook processing environment. Since 15 December 2026, AM workbooks are maintained and validated privately. The operator follows the private repository's current production procedure; each approved data-only public PR replaces only `data.js` and `data-receipt.json`. Do not upload raw workbooks, identity evidence, physical IDs, restricted review records or secrets here. No public workflow rebuilds or commits source data.

The public preflight verifies the committed projection and analytical parity, generates share pages and validates the website across desktop, tablet, mobile, Firefox, WebKit and serial runtime performance. The aggregate gate requires every validation job to succeed. After merge, Pages builds the static site from the committed data and renders legal pages using the configured deployment secrets. Asset versions use the deployment commit SHA. Post-deployment delivery and browser privacy probes remain available.

The historical workbook builder, evidence and ownership/hybrid processing scripts and their source tests are preserved at the immutable [processing source revision](https://github.com/kingdom-3662/alliance-mobilization/tree/b4dda3172a84766fd4cf203affa942b5e35530cc) used by the private pipeline. They are no longer duplicated on public main. Do not remove the pinned revision or rewrite history without a separate reviewed migration. KvK and membership sources are not published or integrated as new performance views by this cleanup.

## Local website development

- Install Python dependencies: `python -m pip install -r requirements.txt`.
- Verify committed data: `python scripts/check_delivery.py`, `node tests/validate-data.cjs`, `node tests/validate-analytics.cjs`.
- Generate share previews: `python generate_share.py`.
- Serve locally: `python -m http.server 8000 --bind 127.0.0.1`.
- Install browser test dependencies: `npm install --no-audit --no-fund`; use the relevant browser installation instructions in [CONTRIBUTING](CONTRIBUTING.md).
- Run browser validation with `npm test` or `npm run test:staged`. Run isolated performance validation with `npm run test:performance`.

The application loads committed `data.js`; calculations use `analytics.js`, rendering uses the shared shell and route modules. Static share output is generated, not a separately edited dataset.

## Automated website validation

Preserve the eight public quality gates described in [CONTRIBUTING](CONTRIBUTING.md#validation). Validate exact PR head and verify deployment separately; no raw workbook rebuild in public CI.

## Documentation maintenance

Maintain current rules in DESIGN, METHODOLOGY, CONTRIBUTING and this README. Record dated implementation and verification evidence in AUDIT; historical review documents are not current operating instructions. Keep terminology and links synchronized, and retain prior decisions in Git history. Do not alter scoring or publication scope through documentation edits.

## Documentation

| Reference | Purpose |
| --- | --- |
| [DESIGN](DESIGN.md) | Visual system, component rules and responsive behavior |
| [METHODOLOGY](METHODOLOGY.md) | Performance calculations, eligibility and analytical definitions |
| [AM name reference](AM-NAME-REFERENCE.md) | Exact name transcription and established corrections |
| [CONTRIBUTING](CONTRIBUTING.md) | Development, validation and release procedures |
| [AUDIT](AUDIT.md) | Current quality audit and historical evidence links |
| [ROADMAP](ROADMAP.md) | Priorities and future development |
| [PRIVACY-REVIEW](PRIVACY-REVIEW.md) | Privacy decisions and outstanding review items |
| [QUALITY-AND-PRIVACY-PLAN](QUALITY-AND-PRIVACY-PLAN.md) | Source separation and quality safeguards |
| [KINGDOM-DATA](KINGDOM-DATA.md) | Historical kingdom source semantics |
| [HYBRID-PERFORMANCE-REVIEW](HYBRID-PERFORMANCE-REVIEW.md) | Reviewed hybrid scoring implementation |
| [IDENTITY-WORKBOOK-MIGRATION](IDENTITY-WORKBOOK-MIGRATION.md) | Historical identity migration |
| [JOINT-CONTROLLER-ARRANGEMENT](JOINT-CONTROLLER-ARRANGEMENT.md) | Joint controller responsibilities |

Maintain translations in the five locale JSON catalogs and regenerate `locales/catalogs.js` with `node scripts/build-locales.cjs`. Preserve authored keys, placeholders, raw identity values and display-only number/date formatting. Follow DESIGN and CONTRIBUTING for changes. Preserve keyboard focus, touch behavior, accessible labels, shared controls and semantic colors.

For earlier implementation details, release notes, source maintenance instructions and screenshots, see the [README before production cleanup](https://github.com/kingdom-3662/alliance-mobilization/blob/85a4e0b51dcb24698f832ee17551845f26f18550/README.md). Historical instructions are not current operator procedures.
