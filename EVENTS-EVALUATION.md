# Events experience evaluation — rollout phase 5

Status: historical comparison. **Decision (10 December 2026): adopt Events Beta as the permanent Events experience.** The original overview/detail renderers are retired; canonical routes are `#events` and `#event/{id}`, with former Beta bookmarks redirected. The historical findings and recommendation below describe the pre-consolidation state.

## Evidence and scope

Reviewed the rendered original and Beta overviews and event details at 1440 × 900, 768 × 1024 and 390 × 844 from validation workflow [42](https://github.com/kingdom-3662/alliance-mobilization/actions/runs/48607057677) (PR #171, 51 passing browser tests). Compared source renderers, shared result-table behavior, analytical scope and task paths. Data snapshot: nine recorded events through November 2026. This is a heuristic/task walkthrough, not timed usability testing, a new accessibility certification or a statistically validated score.

## Task-based comparison

| User task | Original Events | Events Beta | Assessment |
| --- | --- | --- | --- |
| Understand latest outcome | Latest card: 274,910 points, 2nd, +2.8% vs September; historical chart summary emphasizes mean | Recorded results plus latest 274,910, +2.8%, reference event, all-time best and placement toggle | Beta clearer outcome hierarchy and distinct latest vs historical context |
| Identify highest points vs best placement | Highest-points card February 2026 (313,350; 4th), best rank visible in June card | Recorded best placement 1; chart toggles rank and points with dated best | Beta separates two distinct achievements, original makes record card readily visible |
| Compare requirement performance | Direct per-event labelled lollipop, historical mean 77.6%, latest 66.7%, +8.5 pp | Requirement met history, latest 66.7%, period-scoped six metrics; sortable history and requirement attainment | Original provides more direct exact historical labels; Beta offers greater explanatory context |
| Understand why performance changes | Alliance points, quest efficiency and requirement completion | Six descriptive Reliability and Contribution metrics, selected-period summaries and all-event chart history; separate contribution distribution | Beta: richer analytical evidence without a composite event score or causal claims |
| Scan historic event facts | All nine cards expose date, points, placement, minimum, level, top scorer, scorer points and previous-event change | Sortable rows expose date, placement, points, requirement met and attainment; extra facts require opening detail | Original better for rapid factual browsing and recognition; Beta better for numerical comparison |
| Investigate uneven contribution | No dedicated distribution on overview | Selected-event median, average, top-20% share, 150%+ share and entry/point attainment bands | Beta uniquely supports diagnostic questions |
| Find below-minimum governors | Shared table, search, filter, sorting, pagination, explicit status with row tint | Same data and controls, restrained neutral rows and explicit status; jump to player results | Functionally equal for shared listing; Beta visually calmer; original tint helps rapid scanning |
| Review one event quickly | Six recorded-result tiles and explicit previous-event comparison | Compact recorded strip, reward and six metrics; progressive disclosures | Original quicker for points/quest change; Beta better analytical structure; preserve previous-event comparison if later consolidating |
| Understand data limitations | Simpler presentation | Affected-metric exclusion notes and event-level data quality, reported versus reconstructed totals | Beta more transparent |
| Mobile navigation and reading | Shorter page, larger history cards, original requirement axis remains fixed during scroll | Longer default page, responsive metric rows, direct history jump, compact/full history table | Original simpler for quick facts; Beta supports both analysis and rapid access through jump; compact history hides secondary requirement columns |

### Observed November 2026 examples

- Both detail pages show 135 recorded player results, 90 meeting minimum, 45 below; alliance points 274,910, 2nd placement, level 18, minimum 1,800, reward Boots. These are account-level results, not a kingdom membership count.
- Original provides the September comparison explicitly (alliance points +2.8%, points/quest +1.5). Beta records the same quest efficiency (176.8), adds 88.9% active scoring share, 100.0% valid-record quest completion (four excluded), and 113.1% requirement attainment.
- The six descriptive event metrics are not the normalized player performance metrics. Requirement met (bounded share) is not requirement attainment (uncapped mean ratio).
- Original overview names AndziaARCH as November top scorer (5,800 points). Beta shared listing shows that result on event detail, but its overview history does not expose top scorer.

## Visual and interaction assessment

- Original retains a useful chronological browsing experience and direct value labels. Its legacy six-tile event detail and row tints are more visually repetitive than the Beta equivalents.
- Beta matches Dashboard, Players and Signals in section hierarchy, neutral surfaces, blue Reliability and gold Contribution. It is the stronger basis for a coherent analytical product.
- Beta's overview is longer, especially at narrow widths. Do not add a new dashboard of redundant metrics. Keep detail disclosures collapsed by default and table navigation immediately accessible.
- Tablet full-table column labels can be crowded; verify header wrapping and spacing in phase 6. Scripted screenshot navigation can show legitimate keyboard focus outlines: do not confuse that with default pointer styling.
- The original overview and detail now receive reciprocal comparison links to Beta, and an equivalent direct history jump on the overview. These are parity aids, not an implementation choice. The regression test compares event identities and actual shared visible result rows (including below-minimum filter) and checks independent route state.

## Recommendation and decision gate

Prefer **Events Beta as the future analytical foundation**, but retain the original version's faster access to historical facts, explicit previous-event comparison and top-scorer recognition before considering consolidation. These are gaps to resolve with focused design, not reasons to copy every old module. Possible later refinements: lightweight optional historical facts (top scorer, minimum, reward/level where useful), concise event-detail previous-event comparison using the existing definitions, and clearly accessible exact historical values. Avoid changing metric definitions, inventing event scores, duplicating analytical cards, or inferring causes from correlations.

The original recommendation was to await explicit approval before consolidation. Approval has now been given; preserve all event IDs, redirect former Beta bookmarks and verify all recorded result rows against source data. The former overview's card layout, top-scorer summary and previous-event comparison are retired with it; no data is deleted.

## Phase 6 acceptance criteria

- Reflow and zoom: narrow phones, intermediate tablets and wide desktops; no document-level overflow, accessible contained tables, sufficiently spaced/wrapped column labels, no clipped labels or controls.
- Keyboard, touch and pointer: visible focus, meaningful heading/region names, independent selection controls, accessible tooltips and disclosures, correct direct and history navigation, meaningful empty and unavailable states.
- Analytical integrity: same recorded facts, explicit denominator and time scope, same shared table rows/filters/sort, no changes to score formulas.
- Visual consistency: actual desktop/tablet/mobile captures of default and interactive states; check spacing, type, contrast and semantic color use. No decorative UI expansion.
- Final review: document automated versus manual coverage, outstanding limitations, and separately evaluate whether Events consolidation has been authorized. No untested WCAG-compliance claim.
