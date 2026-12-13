# Private identity workbook migration (phase 1)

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
