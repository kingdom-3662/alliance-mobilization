# Hybrid performance methodology — review proposal

Historical review record, 14 December 2026. Leadership selected the hybrid model and existing main-and-farm ranking population. The approved R07 hybrid release is now in production; the subsequent minimized cutover did not change its methodology. This proposal preserves its original review-stage decisions, not current release authorization. [METHODOLOGY.md](METHODOLOGY.md) is the authoritative scoring reference.

## Data model and invariants
- Preserve every raw account result and its exact observed name, rank, points, started/completed counts and event ID. Distinguish physical character, operator, ownership interval, role interval and analytical profile.
- Principal performance follows confirmed main-character roles of the same operator across characters. Farm/secondary results remain individually assessed by character and operating period; no result may enter two analytical profiles. Physical-character history is a separate factual projection, not a second ranking population.
- A role change partitions results by qualified event attribution. A transfer partitions ownership; never assign the prior owner's results to the successor. Uncertain intervals, role overlaps, joint operation and transfers during an event require explicit review; no inferred dates or ownership. Preserve the existing fallback for unresolved cases until qualified.
- Existing six metric formulas, thresholds, raw event benchmarks, event placements and ranking population policy are unchanged. Recompute all-time, fixed recent window, Signals, classifications, coverage, leaders and ranks against the candidate population; compare all profiles including unchanged ones. A changed participation denominator requires event-specific eligibility evidence.
- Stable IDs and redirects require separate review; never redirect an old owner to a new owner or a farm to a main if its link becomes ambiguous. Do not change published data, CI production paths or legal pages during review.

## Inventory and initial recorded-result reconciliation
Current public source has 10 events, 1,330 raw rows and 334 legacy profiles before the approved ownership overlay. Review the actual deployed overlay, including December append-only results, as the baseline. The family contract contains 219 cards and 76 distinct family-data groupings; 12 groupings have explicit transfers, role changes, multiple mains or joint operation. These are discovery counts, not a complete private ownership inventory.

| Case | Review action |
| --- | --- |
| świoniu | Main continuity: 6 original + 4 new main results = 10 / 25,390 points. Farm: 2 / 4,810. Original physical character's same-owner history: 8 / 20,930. Later Andzia ownership separate. Four Ares transfers dated 8 Aug 2026. |
| ANS / Urbisa | ANS main candidate: 4 old + 6 new main results = 10 / 19,550. Old main's subsequent farm results: 6 / 11,050. Urbisa: 4 / 17,430 separately. Exact role/transfer boundary requires event evidence. |
| Ares / ms2 | Audit physical-character assignments behind legacy Ares name chain, both operators' main histories and all eight transferred farms. June and July Aresツ zero rows (ranks 118 and 134) have includeInPlayerStats=false. Leadership confirmed 14 December 2026 that Ares still operated this former main in both events, as a secondary from acquisition of the new main until transfer to świoniu on 8 August 2026. Treat both as candidate included results of a separate Ares secondary-role assessment, never as additional main results. The legacy collision rationale is superseded; propose removing these exact exclusions only after full impact review and explicit release approval. Secondary role started 1 June 2026, the confirmed acquisition date of the former ms2 main. Former ms2 farms were acquired together on that date. No inference of any other row or ownership period. |
| MonkeyDbroutch / Zoro | Main candidate for MonkeyDbroutch: 2 former + 5 subsequent results = 7 / 16,790. Zoro's prior owner and any prior main history remain separate; check role/event boundaries. |
| KaRa92 / Monkey D・Aby | Candidate main: February 920 + June 2,080 + July 4,450 = 3 / 7,450. MiniKaRa92 subsequent farm rows separate; former Aby results separate. Qualify gaps and role boundary. |
| Andzia | 3Andzia3 ownership and event attribution separate from former operator. |
| Donnata / Fireball / Symphony | Distinguish establishment of team from start of joint operation; qualify role/ownership dates for each joint character; no personal double counting. |
| FarmFarm | Former swioniu vs June 2026 result 1,540 remains historical; attribution after rename unresolved. |
| Other approved periods | Review Icefarm, BloodSweat, BloodSweat1, Dede Korkut F 1, Adrian, YeLLoW, benimaru/1ESCANOR and Symphony F3/F4; do not equate name continuity with operator continuity. |

The counts above are exact-name raw-row reconciliations, not an approved score simulation. In particular the Ares legacy chain is not a qualified physical-character partition. Cross-check all public periods, private master and native observations; inventory unknown ownership and unresolved roles, even when no public family card exists.

## Review workflow and release gates
1. Locate latest private master revision and reconcile confirmed changes (Mr Chess, świoniu, FarmFarm, reciprocal transfers). Do not publish private workbook or evidence.
2. Build an event-scoped manifest with one assignment per included row, explicit exclusion decisions, role/ownership and eligibility evidence. Include all existing overlay periods and December append-only data. Use source and analytics fingerprints. Keep unresolved rows in a documented fallback, never silently merge.
3. Build a read-only shadow evaluator using the actual approved deployed baseline and existing analytics. Assert source invariance, no duplicate event per analytical profile, complete partition, exact row/points/quest conservation (except explicitly reviewed inclusion changes), unchanged raw event aggregates. Test synthetic transfers, role changes, unknown boundaries and joint operation. Run privately on actual data.
4. Report before/after all-time/recent metrics, classification, signals, eligibility, rankings, coverage, all changed and unchanged profiles and exceptions. Show raw totals separately from normalized scores. Review URLs and character-history presentation.
5. Present unresolved qualifications and actual scoring impact to leadership. Explicit approval required before production changes; validation and deployment are separate gates.

Privacy architecture remains deferred. Legal publication remains separate. No populated private inputs or reports may be committed.

## Leadership qualification — 14 December 2026

- August świoniu main (1,860 points) and farm (2,850 points) attribution explicitly confirmed despite transfer during event.
- Ares acquired former ms2 main and transferred farms together on 1 June 2026; original main secondary from then until 8 August transfer. June/July zero rows remain candidate reinstatements only.
- MonkeyDbroutch September, November, December 2026 outside assessment. KaRa92 March eligible/missed; August, September, November and December outside assessment (November explicitly confirmed in follow-up).
- ArthurDayne/Veto histories separate. Symphony: leadership approved Option B, separate historical individual and joint-operation assessments per character. Preserve historical joint results on dissolution; attribute subsequent individual operation separately. Distinguish team establishment, character-specific operation start and event responsibility.
- Mandatory Excel checkpoint: explicitly instruct operator to remove exactly the two Ares scoring exceptions only after final impact approval and coordinated release readiness. No production changes authorized.

## Final joint-operation qualification

Leadership approved Option B and preservation of historical joint assessments on dissolution on 14 December 2026. A team is a distinct operating context, not an additional aggregate ranking entry. Each jointly operated character has a separate assessment; no individual receives duplicate credit for a joint result. Team formation alone does not establish a change of operator. Qualify effective operation dates and event responsibility per character. Upon dissolution retain the joint historical profile and attribute subsequent results to the confirmed operator under the hybrid role rules. Aggregate team analytics deferred. Production activation remains subject to final impact review and explicit approval.

## Final Symphony character qualification — 14 December 2026

Leadership confirmed joint operation of the former Fireball main and F1/F2 from 28 October 2026. Former Donna2 and Donna3 transition on 12 December 2026. The December F4 result (2,520 points in the current provisional snapshot) is explicitly attributed to Donnata's individual historical operation, not the joint period. Preserve original event rows; do not infer result responsibility solely from the observed name or transfer date. November main and December main/F1/F2 results fall within the confirmed joint context. Keep missing-event eligibility unassessed unless independently qualified. No production activation or Excel exception removal is authorized by this qualification.


## Approved hybrid presentation contract — 14 December 2026

Leadership approved all ten UX decisions. This is a review-only specification, not authorization to activate scoring.

- Players defaults to current assessments; offer a historical assessment filter. Historical status is independent of activity, rating and ownership confidence. Filtering must not change global all-time ranking positions. Do not infer historical status from a missing result.
- Include eligible historical assessments in all-time rankings; retain existing Dashboard eligibility and qualification rules. No aggregate team entries or change to the agreed ranking population.
- Every profile header displays its assessment context immediately below the player name, including main, farm, secondary, joint operation, historical period or explicitly unqualified role as applicable. Never manufacture a role. Use localized neutral treatments; no additional semantic color.
- Not rated retains the performance overview and explains the recorded count and applicable all-time or recent eligibility requirements, including other missing metric evidence where relevant. No fabricated zero score.
- Recorded results shows only the selected assessment's results. The existing collapsible character-family module near the bottom exposes related historical periods and links to their assessments, preserving physical character continuity. Show warnings only for genuinely unconfirmed ownership.
- Search returns all relevant current and historical assessments with distinct context, prioritizing current where relevant. Preserve existing Unicode normalization and exact identity distinctions.
- Stable assessment IDs underpin profile and comparison links. Preserve unambiguous legacy links; ambiguous links must offer a compact assessment selection rather than silently redirecting to a different operator or role. Preserve unrelated comparison selections, period and navigation state.
- Compare supports historical and current assessments with explicit context and unchanged scoring eligibility. Signals never cross unrelated operator or role assessments. Event rows remain faithful to the recorded result and link to its qualified assessment.
- Joint operation uses the neutral team icon and existing family design. Historical joint achievements survive team dissolution; no additional team aggregate scoring.
- Release scoring and presentation together after definitive dataset reconciliation, full shadow impact review, explicit leadership approval and integrated validation. Keep the two Ares Excel scoring exceptions until the coordinated removal checkpoint.

### Integrated acceptance criteria

Validate all five language catalogs and rendered contexts, light/dark mode, desktop/tablet/mobile layouts, keyboard and screen-reader labels, no horizontal overflow, existing spacing and typography, sorting/filter persistence and back navigation. Verify KaRa92/MiniKaRa92, Ares secondary zero results, świoniu's main and farm periods, ANS and Urbisa, MonkeyDbroutch and Zoro, Symphony's joint versus individual histories, and ambiguous/unambiguous old profile and compare URLs. Preserve current ordinary profile appearance except for the approved context line. Verify the raw-row, scoring and benchmark invariants; no production activation from this documentation change.

## Deferred former ms2 farm identification — leadership decision, 14 December 2026

Six known physical former ms2 farm characters cannot be reliably matched one-to-one with the five legacy AM farm identities. Leadership accepts this residual uncertainty for the current rollout. Preserve historical result identities and confirmed ownership boundaries; do not infer missing physical keys, combine profiles, or manufacture a character match. Use the explicitly unqualified assessment context where a physical assignment is not established. This deferred mapping is not a release blocker; reconsider only if reliable evidence becomes available. All other release gates and the coordinated Ares Excel exception removal remain unchanged.
