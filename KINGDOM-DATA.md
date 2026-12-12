# Kingdom evidence foundation (schema v1)

## Scope

Review-only sidecar for improving Alliance Mobilization data qualification. Preserve all legacy identities, links, event records, scoring exceptions and analytical fingerprints. No KvK UI, alliance-membership tracking, ownership inference or revised scoring in this phase.

## Inputs and provenance

- `kvk-kingdom-stats.xlsx` at repository root: campaign sheets named `KVK<n> 3662 (Total Campaign)` or `KVK<n> 3662 (Passes & KL)`; campaign metadata in B3:C10; character headers in row 12; ID B and name C, including the historical Chracter-Name spelling. Ignore the explicit Average footer, not malformed character rows. Preserve named metric columns, raw cached values and metadata separately by reporting scope. Original workbook is authoritative for formula definitions, auxiliary tables and formatting.
- Total Campaign: complete population of 3662 at campaign end, regardless of alliance/activity; positive and negative observations are supported at that date.
- Passes & KL: registered cohort, measurements collected at selected fight dates; registered characters who leave before King's Land ends remain included. No confirmed end-of-KL snapshot date or negative membership inference. Keep campaign range and registration evidence; do not pretend a fixed observation date 2.5 weeks earlier. Metrics overlap Total Campaign and must never be added together.
- Monthly input is optional. Provisional adapter `kingdom-monthly.xlsx`: one complete population per sheet, ISO date sheet name (YYYY-MM-DD), A1 Character-ID, B1 Character-Name, optional named metric columns. Actual monthly export format and completeness must be inspected before adoption. Use actual dates, not month labels. No requirement for data before June 2026.
- Existing generated `data.js`: read-only exact-name candidate matching against original event display names, including excluded scoring rows; candidate is not verified identity.

## Canonical evidence output

`python build.py` followed by `python kingdom_evidence.py` regenerates `kingdom-evidence.json` when at least one source workbook is present. Optional paths: --campaigns, --monthly, --am-data, --output. No input is a supported legacy build state. Explicitly malformed inputs fail validation. Output is ignored by Git and not included in Pages artifacts. Workbooks remain raw source; file hash, sheet and row retain provenance. The source loader uses the existing openpyxl build dependency.

Schema v1 contains sources (metadata, reporting scope, snapshot date where supported, rows and named metric values), characters (permanent string Character ID, observed names/source rows, complete snapshot states, observed transition bounds), mobilizationCandidates (legacy player ID, event ID, zero-based row index, display name, exact candidate IDs and match status), and nameConflicts (same observed name across multiple IDs). Transition bounds are after previous complete observation and by next differing observation. Entry may represent creation or return; there may be additional unobserved transitions. Initial/final observations are not exact arrival/departure dates. No presence interpolation or performance denominator changes. Same-day contradictory complete populations fail rather than overwrite; registration cannot override a complete snapshot.

## Future phases

Review exact-name candidates, unmatched names, historical aliases and ownership cases with leadership. Resolve the now-supported identity register and temporal ownership assertions; implement stable public player links and legacy redirects only after separate approval. An AM result can strengthen membership evidence only after its character identity is reconciled. Add monthly data via a dedicated adapter if actual format differs. Evaluate event-level membership uncertainty, coverage, old/new scoring in parallel; only adopt changes after methodology approval. Preserve both KvK reporting scopes for future performance modules, without building their UI now.

## Tests

`python -m unittest discover -s tests -p 'test_kingdom_*.py'` covers campaign format, footer, optional monthly format and narrower transition windows, duplicate IDs, same-day contradictory populations, registration not being a snapshot, multiple observed transitions, and candidate ambiguity. CI runs tests and optional import alongside existing analytical parity. The real workbook was successfully imported and full validation passed in run 49022297652; PR #308 is merged.

## Persistent identity decisions

`kingdom-identity.json` is the version-controlled decision register, independently validated by `kingdom_identity.py`. Stable opaque player IDs and relationship IDs are assigned once; names are labels, not identifiers. One player may control many characters simultaneously. Each relationship stores an optional exact Character ID, observed name, role (main/farm/secondary/unknown), from/until dates and provenance. Known dates use half-open intervals [from, until); null means unknown, not unlimited ownership. Conflicting bounded ownership or role assignments fail validation; missing IDs/dates and IDs not observed in the source are review items. Undated name assertions are not resolved automatically, even if an exact name candidate exists. Roles may change over time. Existing AM subjects, results, scoring, links and UI remain unchanged. The register is reapplied on every rebuild and review evidence is included in the non-published Actions artifact. Initial leadership-confirmed farm relationships for LanweiiF/LanweiiiF and Symphony are recorded without guessing IDs/dates. No combined player scores or KvK interface.

Every source workbook or identity register change triggers a complete rebuild. The Actions summary reports unresolved candidates and register review items, with an annotation when review is needed; detailed review JSON is retained as a workflow artifact for 30 days, not published. Invalid source/register data stops deployment. No automated notification beyond GitHub Actions status/annotations is configured. 

## Grouped reconciliation review

Schema v1 now includes additive `identityReview` groups by legacy profile and displayed name, preserving affected event IDs and row indexes. Candidate reasons are separately labeled: exact ambiguity, another exact name in the same legacy profile, NFKC/case/space equivalence, relaxed script/accents/decorations, and spelling similarity. The last two are deliberately weak suggestions: only a limited explicit Cyrillic lookalike mapping is used; names and original code points remain unmodified. Keep every stronger candidate and up to five fuzzy observed names; this is not exhaustive identity proof. Multiple exact candidate IDs across a legacy profile are flagged even if each individual row is unique. No candidate becomes an accepted match, ownership assignment or score input. For screenshot transcription, use [AM-NAME-REFERENCE.md](AM-NAME-REFERENCE.md) only for approved corrections consistent with the screenshot. The reference is not an alias substitution table.

## Monkey D / Zoro reconciliation note (2026-12-12)

Leadership confirms Monkey D Bro belonged to the player later known as MonkeyDbroutch; Monkey D・Ace is a different player, approved by leadership to be treated as Zoro. Character 161665634 is observed as Monkey D Bro in KvK5 Total and as Zoro variants in KvK6/7; Leadership subsequently confirmed Ace acquired Character ID 161665634 from MonkeyDbroutch. Monkey D Bro was MonkeyDbroutch's former main; 189647067 was his subsequent main. All eight reviewed Broutch farms are confirmed. Ace and Zoro are treated as the same player under the stable player ID p-000010, labeled Zoro. Main/farm roles and the four proposed farm relationships remain unresolved. Exact transfer dates are unknown. The existing AM Name changes chain links Bro and Ace and therefore cannot be treated as proof of same player. Preserve current AM scoring/legacy identities until explicitly approved changes. Keep Monkey D・Aby, Monkey D・300 and Monkey D・Sabo separate pending evidence. Do not assign their owners or IDs from naming similarity.
