# Private identity workbook migration (phase 1)

**Historical implementation record.** The approved ownership and hybrid releases are deployed; source processing and workbook imports now take place privately. The commands below refer to the [pinned historical source](https://github.com/kingdom-3662/alliance-mobilization/tree/b4dda3172a84766fd4cf203affa942b5e35530cc), not public main. Do not copy identity evidence, workbooks or qualification records into public Git. See [README](README.md) for current operating boundaries and [METHODOLOGY](METHODOLOGY.md) for current scoring rules. Preserve the dated decisions as historical evidence.

The central identity workbook is intended to become the manually maintained
authority for identity information. AM event sheets and Scoring exceptions
remain independent. The live character-based scoring algorithm, existing AM
name mapping, generated data.js and Pages deployment are unchanged.

Run locally with the repository's existing Python requirements:

    python kingdom_identity_workbook.py /path/to/private-workbook.xlsx --output /outside/repo/private-review.json

The new schemaVersion 2 JSON is a **private review** export; it is not the
existing schemaVersion 1 public register and must not be passed to the old
loader. It preserves sheet rows, name spellings, unknown dates, ownership,
multiple historical roles and team operation separately. Dates are not inferred.
The legacy AM links are classified against exact observed names; same-character
evidence alone does not establish same-owner continuity. Planned names cannot
resolve legacy links. Every legacy link remains subject to manual review.

Only synthetic workbook fixtures are used by CI. Do not commit the populated
workbook, private JSON, qualification reports or new ownership data, or upload
them as CI artifacts. Explicit private output outside the checkout is required.
The existing screenshot reference remains the authority until an independently
reviewed generation/publication step is implemented.

Next gates:
- Run this importer privately against the current workbook and resolve schema
  errors. Review unresolved and overlapping ownership/role intervals.
- Reconcile legacy AM name chains against native observations, exact event-date
  evidence and confirmed transfers. Do not rewrite AM historical results.
- Establish a character-level mapping and compare all historical event rows,
  inclusion flags and calculated scores against a baseline. No combining
  characters, selecting a best/main character, or auto-creating exceptions.
- Generate and approve screenshot-only corrections separately.
- Only after parity and publication review, switch sources and implement the
  Option H relationship view. Existing Name changes sheet remains in use until
  then.

## Consolidated phase 2: private shadow pipeline

Run from the checkout with existing requirements (all paths are examples;
the output directory must be new and outside the checkout):

    python kingdom_identity_migration.py /private/identity.xlsx --am-data data.js --reference AM-NAME-REFERENCE.md --output-dir /private/identity-review --language en

Outputs: full private review JSON, exact candidate matching by AM event row,
a screenshot-reference **candidate** appendix, an offline responsive family
preview and a parity report. No AM row is reassigned, even if a candidate is
unique. The current workbook contains undated assertions: the preview shows
their status and unknown dates, not inferred dates or ownership intervals.
The offline preview implements the featured-main/secondary and farm-table
layout, stacks on mobile, groups additional farm rows in expandable batches,
links character detail anchors, retains historical roles and dissolved teams,
and translates interface labels into en/de/es/fr/pl. Source data/evidence is
not translated. It does not expose a live public profile link before stable
mapping is approved. It has no network dependencies and is not included in
Pages. Do not upload the generated HTML or JSON to GitHub or CI artifacts.

Optionally pass --candidate-am-data /private/candidate-data.js to require
strict equality of the complete JSON payload (including row order, existing
profile IDs, scoring flags and aggregate values). Without that flag the
parity report explicitly says not_run. This is intentionally a shadow-phase
gate, not approval of future ID-changing mappings. Existing same-input
analytical CI remains active. Removing the AM Name changes sheet or
activating identity-aware production links is prohibited until an approved
mapping and historical parity review exist. Only screenshot-specific
corrections may be considered for future separate publication; never turn
ownership or name histories into global transcription aliases.

The new module preserves all 18 source workbook tables and checks bounded
confirmed ownership/role intervals. Unknown dates remain unknown.

## Private workbook compatibility and qualification audit

Existing relationship references can use either r- or q- followed by six
digits. Both are stable references; do not renumber or infer their semantics
from the prefix. The private qualification summary distinguishes missing
character references, temporary character references, and numeric governor
references. Counts are ownership records, not distinct physical characters:
separate historical owners can refer to the same unresolved character.
Resolved temporary character references are retained for audit only.

All identity intervals with missing endpoints remain unresolved. The preview
keeps temporary and missing references out of featured current roles and
displays the recorded status and period for farm rows. The new
qualification-summary.json output is private and is not included in the
production build or CI artifacts. The AM source switch remains blocked until
the full private compiler, row mappings and parity checks have been reviewed.

## Event-scoped identity decisions

Exact native names, explicitly qualified AM name links, and the two sides of
observed or user-confirmed rename histories are separate evidence channels.
Planned/unobserved name changes do not enter candidate matching. Historical
names may be reused by different governors, so a unique candidate is still
not an approved identity. Dated observations are exposed as evidence, never
converted into inferred ownership periods.

Each AM row has a stable event ID, zero-based row index and a SHA-256 digest
of the complete row. The generated private am-row-decisions.json is bound
to both the full AM input and the complete compiled private identity register.
All rows begin pending. A reviewer may mark a row qualified with an evidenced
numeric governor ID and a written reason, or retain_unresolved with a reason
and no ID. No automatic qualification is performed. Duplicate row decisions,
duplicate governor assignments within one event, stale inputs, invalid
candidates, and missing evidence fail validation. Even fully reviewed
manifests do not authorize a production source switch.

Pass --decisions /private/am-row-decisions.json to validate an existing
private manifest against exactly the same AM and identity inputs. Keep all
outputs outside the checkout. This review process never modifies AM scores,
profile IDs, inclusion flags, or the Name changes worksheet.

## Participation timeline: kingdom membership evidence

Pass --kingdom-evidence /private/kingdom-evidence.json to the private
migration review command to generate event-membership-review.json for every
native governor and AM event. Complete-population snapshots support presence
or absence only on their actual observation dates. Consistent observations
bracketing an event support likely membership or likely absence, not confirmed
continuous membership. Qualified AM appearances (validated event-row decisions)
provide presence within the event range, not an invented observation date.
Mixed, missing or unbounded evidence remains uncertain. The private output
contains no public profile mapping and is explicitly not approved for release.

The timeline consumes the optional public eventMembership contract only when
schemaVersion is 1 and publicationApproved is true: profiles maps the exact
existing public profile ID to event IDs and reviewed statuses. No producer of
this public contract is included; its future production requires separately
approved event-specific identity mapping and publication review. Allowed
statuses: confirmed_member, confirmed_outside (only with documented membership
or absence covering the event), observed_member, likely_member, likely_outside,
uncertain. Existing recorded/excluded rows take precedence. No membership
inference changes score inclusion or analytical eligibility.

## Private scoring-impact report

Before approval, prepare a complete private profile/event review matrix
(schemaVersion 1, profiles object keyed by existing profile and event IDs).
Use the event-membership evidence and validated identity/ownership decisions;
never treat a unique name candidate as an approved assignment. The new
review statuses include before_joining, after_leaving and outside_ownership
only when supported by the evidence. Unresolved status remains explicit.
Run locally:
`node scripts/review-participation.cjs /private/review.json /private/score-impact.json`.
Both paths must be outside the repository; the report must not already exist.
The tool evaluates current vs proposed all-time/recent scores, classification,
signal participation and row-level eligibility for every profile, and reports
conflicts. It simulates the revised policy in memory, does not create an
approved production mapping, and never modifies data.js. Review all impacts
and obtain explicit publication/scoring approval before activation.

## Option H website presentation contract

The player profile contains a collapsed-by-default Character family card as its
final module, immediately after Event history. Profiles without approved family
information show no empty card. The renderer accepts an optional
`characterFamilies` object (schemaVersion 1, publicationApproved true,
profiles keyed by existing public profile ID). Each family has characters
with numeric governorId, exact name, role main/secondary/farm/unknown,
and optional existing public profileId for navigation; currentGovernorId is
optional. Optional history contains enumerated kinds previous_name,
previous_owner, role_changed, transferred, joined, left, rejoined, display
name, optional governorId and reviewed ISO dates. Optional teams contain
name, status current/former, optional operation joint/individual and
dissolved boolean. Only approved minimal display fields may be exported;
unqualified information, evidence, raw workbook and private identifiers
must never be included. The renderer rejects missing approval, duplicate
characters or invalid shapes and shows no empty placeholder. There is no
producer or production mapping in this PR. No grouping or scoring changes.

## Ownership-period assessment (Option B): private shadow review

The selected policy separates different ownership periods of one character,
keeps actual same-owner renames continuous and never aggregates different
characters. Evidenced kingdom membership determines farm eligibility within
the relevant period. The current public profile construction and scoring
remain unchanged until a separately reviewed release. An unresolved legacy
profile retains its exact old scoring, including recent windows and signals.

Use `node scripts/review-ownership.cjs /private/ownership-manifest.json /private/new-impact.json`.
Both paths must be outside the checkout; the output must not exist. Compute
the SHA-256 of the exact current data.js bytes for sourceFingerprint. The
private manifest schema is:

    {
      "schemaVersion": 1,
      "purpose": "private_ownership_review_only",
      "sourceFingerprint": "<sha256 of current data.js>",
      "groups": [{
        "id": "period-example",
        "characterId": "123",
        "ownerRef": "private-example-owner",
        "label": "Fictional label",
        "periodEvidence": "Reviewed source and transfer window",
        "rows": [{
          "eventId": "example-event",
          "rowIndex": 0,
          "row": "<replace with exact original JSON row object>",
          "evidence": "Reviewed event-specific identity and ownership"
        }],
        "events": {
          "example-event": {
            "ownership": "within",
            "status": "likely_member",
            "evidence": "Reviewed membership and ownership evidence"
          }
        }
      }]
    }

All groups, exact rows and event decisions require private review; this is
not an auto-matcher. Bind the manifest to the retained workbook revision in
the private evidence notes. Each period has one governor and one owner;
a returning owner may have a separate period. Complete all event statuses
for each proposed period. Ownership states: within, outside, attributed
(explicit responsibility for a transfer-spanning event), unresolved (only
uncertain membership). Do not use an unresolved ownership interval to
claim absence. If identity/ownership prevents a complete row partition,
omit the affected entire legacy profile from groups. Unknown membership
within a qualified period stays uncertain. A transfer during an AM event
does not by itself establish the owner responsible for that result.
No overlapping assessed periods for the same governor/event.

Every row of each touched legacy profile, including excluded rows, must be
explicitly assigned. No duplicate governor/event row and no change of
points, quest counts, rankings or inclusion flags. The tool checks exact
source player-event records against raw rows; compares original and
candidate analytical metrics using the current analytics.js; verifies
identical fallback profiles and signals; produces a private report only,
with both approval flags false. The private period IDs, evidence and
baseline/candidate linkages are not a public data contract. Split/merged
profiles have no automatic one-to-one score delta. Empty/excluded-only
periods remain unscored. Review cohort changes, attribution and resulting
scores before implementing approved public profile construction, redirects,
and the privacy-minimized export. The normal CI tests only fictional
fixtures, not the populated register. No production activation is implied.

Exact-date user-confirmed completed renames now contribute date-scoped
historical candidates. They remain review evidence, not native membership
observations or global substitutions. Earlier native observations are
preserved independently.

## Mixed ownership and legacy scoring integration

The analytics engine supports an optional schemaVersion 2 eventMembership
contract. Both publicationApproved and scoringApproved must be true. Its
profiles object must enumerate every actual profile exactly once. A value
is either the literal string "legacy" (retain the pre-existing rules) or
a complete event-ID/status map for the entire recorded alliance history.
Unknown or extra profile/event keys, invalid statuses, and missing approval
invalidate the whole contract. Recent and Signals views validate against
the full event list, not just their visible period. Existing schemaVersion 1
remains supported. No contract is supplied in the current production data.

The private ownership review runner now evaluates the combined population
in one run and checks every profile assessment and signal against the two
independent legacy/reviewed runs, including cohort counts. This tests the
actual mixed analytical path without exporting the private mapping. The
report remains private with both approval flags false. The manifest is
still bound to exact source bytes. This does not authorize public IDs,
redirects, family publication or production scoring activation; those
require reviewed field-level release data and impact approval. The AM
workbook build remains unchanged.

## Approved public construction and release (opt-in)

The default workbook build still writes the unmodified legacy data.js.
No actual release file exists in the repository. This is a technical path,
not approval to publish any private data.

1. Run the existing private ownership report on the current baseline.
2. Review exact assignments, ownership/membership, scoring impact, privacy
   fields, notification/suppression, and public names. Prepare a private
   approval JSON outside the checkout: schemaVersion 1, sourceFingerprint
   (exact data.js SHA-256), manifestFingerprint (canonical JSON SHA-256),
   impactFingerprint (canonical JSON SHA-256 of freshly generated report),
   analyticsFingerprint (exact analytics.js SHA-256), publicationApproved
   and scoringApproved (both true only after actual approval),
   familyPublicationApproved (explicit boolean), periodIds (every private
   period ID mapped to a distinct stable profile- plus 32 lowercase hex
   characters, independently allocated and retained privately), redirects
   (only explicitly approved same-owner old-profile-ID to new-profile-ID
   mappings), families (explicit approved minimal Option H fields or {}).
   Run node scripts/ownership-release.cjs fingerprints /private/manifest.json
   /private/impact.json to obtain the four fingerprints after exact replay.
   The command refuses a stale or edited impact report.
   Never reuse a public ID for a different ownership period. An unreviewed
   or split old profile gets no automatic redirect.
3. Run node scripts/ownership-release.cjs prepare /private/manifest.json
   /private/approval.json /private/new-release.json. It replays the full
   review, validates approvals, reconstructs all touched profiles, and
   checks every resulting assessment and Signals entry against the reviewed
   impact. It writes only the allowlisted release fields to a new file
   outside the checkout, without owner refs, evidence notes or private
   period IDs. Family fields must be explicitly selected; no automatic
   expansion or inference from private source. Inspect the output for
   field necessity and release authorization before any publication.
4. Only following actual approval, place the reviewed minimal JSON at
   ownership-release.json through a PR. The workflow applies it to a
   separate staged data file before committing regenerated baseline data;
   then deploys it as site/data.js and generates matching share pages. Preflight
   stages the same reviewed data after baseline analytical parity for
   browser tests. Existing public raw rows remain intact apart from
   their explicitly reviewed profile link; excluded rows remain excluded.
   Profile names, summaries and top-player navigation are rebuilt.
   Retired URLs get neutral recovery; explicitly approved single-target
   redirects also resolve in comparison URLs, without duplicate selections.

The optional release is tied to exact source AND analytics fingerprints.
If a later workbook upload or analytics change invalidates them, the
release build fails rather than reverting identities, scoring stale
membership, or silently changing old links. Until first activation, the
ordinary AM Excel automation is unaffected. After activation, every
changed source requires a refreshed reviewed release; this is a deliberate
safety gate and not automatic identity inference. A removed release
file would revert to baseline; do not remove an activated release without
a reviewed rollback plan. The currently committed baseline remains
available for private review; no raw private source is published by this
mechanism. The release builder validates shape, completeness and exact
source binding, but approval flags alone are not proof of actual legal
approval or authenticity. Keep approval evidence private. Production
legal publication remains independently gated.

### Character-family operation detail

The optional family schema retains version 1 compatibility. Each character
requires a name, role and either an explicitly approved governorId or an
independently allocated opaque characterKey (character- plus 32 lowercase
hexadecimal characters); both may be supplied. The key is not displayed.
Use currentCharacterKey, or the legacy currentGovernorId, to mark the
selected character. Do not derive a public key from a private owner ID.
History may reference a characterKey and explicitly record operation_changed
with operation joint or individual; this does not assert ownership transfer.
Teams may include explicitly approved member labels, jointCharacters (unique
references to the listed characters), established and dissolvedOn dates.
Former/dissolved teams remain historical; no missing date is invented.
Current joint characters are shown under their team rather than duplicated
under individual roles. A team never aggregates scores. Team membership
does not establish which characters are jointly operated: only explicit
references do. Governor IDs, member labels, dates, non-AM characters and
historical relationships remain independent publication-review fields.
The R05 activation publishes an approved, minimized family projection.


### R06 independent relationship qualification

The public family character entry optionally accepts relationshipStatus
(current, confirmed, historical) and exact reviewed ISO from/until dates.
Confirmed indicates a documented relationship whose present ownership is not
established. Historical records are never placed among current roles; until
requires historical status. Missing status retains compatibility with R05.
History entries of kind transferred may include direction (from/to) and
counterparty (approved game-name label). Both fields are required together;
no date or recipient is guessed. Confirmed non-AM characters have no scored
profile unless they independently qualify as an existing AM profile. The
private workbook, evidence, raw governor IDs and internal owner refs remain
outside the export. Keep the opaque character keys stable across the owner
history of a physical character. The 17 owners without safe existing AM
profile anchors are not invented as additional scored profiles.

R06 incorporates the actual AM workbook correction: June C46 and July C25
change świoniu to swioniu. Only these two legacy assignments change; all
approved ownership periods, row selectors, membership statuses, numerical
raw results, analytics and redirects remain identical to R05. The two
legacy profiles are recalculated using the existing methodology. Build regeneration must match
the updated SHA-256 exactly; do not make fingerprint mismatches nonfatal.


### Confirmed ownership status correction

The operator confirmed that previously qualified current families must not be marked uncertain solely because ownership dates are missing. Re-review of the full private master and earlier leadership decisions updates 237 qualified owner/character pairs across 173 existing public profile cards (1125 repeated card entries). Exact unique recorded labels and explicit owner qualification are required; historical, conflicting, explicitly unresolved and legacy “belong or have belonged” records without individual current-owner qualification remain unchanged. Current status does not establish an acquisition date, kingdom membership or scoring eligibility. No name, role, date, opaque key, history, team, row selector or scoring field changes; the public producer output is exactly identical outside characterFamilies. The private evidence and internal identifiers are not committed.


### 14 December — Andzia qualification correction

Original operator wording confirmed all 45 characters in groups A–C belong to one player (one main, one secondary, 43 farms). The earlier register paraphrase was over-conservative. The approved projection changes only 38 confirmed-to-current statuses in 36 existing cards, without assuming acquisition dates or scoring eligibility. The private source should record this correction at its next maintained revision; never upload private IDs or evidence to the repository. Eight Broutch farms and two LanweiiF-family farms remain explicitly unresolved for present ownership, not for confirmed historical affiliation. The current public projection preserves all previous-owner relationships and scoring selectors.


### Native name-transition reconciliation (post-release audit)

Full review of 444 ownership rows, 446 role records, 818 character references, 2,145 name observations and 67 observed name changes identified seven duplicate public opaque character keys representing already-qualified physical characters. Consolidate only family context: ANS has three physical characters (original main renamed ANS FARMأ), Mr Chess has six (ᵂᴵMrChess renamed 亗Mr Chess亗), Sheeeshhh has three (Angela D Pinili renamed ᴾᴴSheeeshhh), and FIGHTIER has nine. The old FIGHTIER F2, F3, F4 and F5 correspond respectively to FIGHTIERメF6, F7, F1 and F2, not like-numbered farms. Preserve old labels in Character history with unknown exact dates; older AM profile routes and selected-character context remain available. No scoring-profile merge or redistribution. Exact replay proves public producer output outside characterFamilies is unchanged. The two ambiguous name labels KaRa92 and LanweiiiF are not guessed or globally merged; existing separately qualified ownership-period mappings remain in force.
