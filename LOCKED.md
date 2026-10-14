# LOCKED — settled decisions (do not silently change)

Read next to STATE.md, every session. These are things a runner may not change without a
tripped gate + Fable review (see `~/local-ai/ORCHESTRATION.md` → "Arbiter Gates"). Any plan
that touches one of these, or any diff that touches its backing files, trips Gate A/B —
handle via waiver or escalation, never silently.

## Invariants

1. **API keys never leave the device except direct calls to each provider's own endpoint.**
   Keys live in localStorage only, no backend relay. (Source: `README.md` §Setup/§Architecture,
   "Keys are stored in localStorage on your device only. Never transmitted anywhere except
   directly to each AI's API endpoint.")
2. **Single-file, no-build, no-framework PWA** (`index.html`). (Source: `README.md` §1,
   "No dependencies except EmailJS and pdf.js... No backend, no build step, no framework.")
   Kept as-is for Track-1 feature work (item 28 plan); any change to this posture (e.g. adding
   a build step) is a PROPOSED-worthy decision, not a silent one.
3. **Meal data is local-first (IndexedDB), sync is an adapter, never a dependency.** The app
   must fully function offline. (Source: item 28 Fable-authored plan §1 Q1,
   `~/local-ai/specs/plans/item28-macrohub-plan.md`, ADOPT WITH MODIFICATIONS.)
4. **Cross-device sync data-placement — RATIFIED 2026-07-09.** See invariant 7 below for the
   confirmed shape. (Superseded: this line previously read "PROPOSED, not yet ratified";
   resolution recorded in full at invariant 7 and in the former PROPOSED section, kept below
   for audit trail.)
5. **Track-2 (nutrition-research job) is a standing, budget-capped, launchd-scheduled job** —
   per-tick ≤30min/≤300 items/≤$1.50 Haiku spend; total-run ≤$10 or 7 daily ticks, whichever
   first, auto-halting. (Source: item 28 plan §2, binding Track-2 caps — mirrors item 15's
   YouTube-pipeline precedent.) Do not run Track-2 unattended past these caps without a fresh
   Fable review.
6. **Provenance labeling is mandatory on food-DB records** (`usda | label | ai-estimated`) —
   AI-estimated records must be visually distinguishable in-app, never silently presented as
   authoritative. (Source: item 28 plan §2 condition 7.)
7. **Cross-device sync data-placement (RATIFIED 2026-07-09).** Local-first IndexedDB remains
   the source of truth; sync is a pluggable adapter, never a dependency (invariant 3). The v1
   adapter is a **private GitHub repo, SEPARATE from the GitHub-Pages deploy repo**
   (`echolightening/macrohub-sync-data`, created 2026-07-09), reachable only via a **PAT
   scoped to the data repo only** (fine-grained, no access to the deploy repo), and **payload
   encryption is default-ON** (client-side AES-GCM, key derived from an operator-supplied
   passphrase via PBKDF2, salt travels with the ciphertext so any device holding the
   passphrase can decrypt) for health-adjacent data. **Confirmed live by the operator in a
   commissioner session on 2026-07-09** — this is the explicit ratification required at the
   M6 operator-gate in `~/local-ai/specs/plans/item28-macrohub-plan.md`'s milestone table;
   closes AGENDA's `macrohub-locked-review-2026-07-09` blocker and item 28's plan milestone
   M6. The substance is unchanged from the PROPOSED item below (kept for audit trail) — the
   Opus critique's three binding additions (separate repo; data-scoped PAT; default-ON
   encryption) are adopted as written, no amendment. Known accepted limitation, stated per
   the critique rather than hidden: last-write-wins per `meal_id` can silently drop one side
   of a two-device concurrent offline edit — acceptable at personal scale. Sync data is
   stored as a single overwritten JSON blob per the critique's anti-repo-bloat guidance, not
   one commit per write. Implementation is milestone M7 (see STATE.md for build status).

8. **Open Food Facts (ODbL) records are flagged-and-segregated, never excluded, never
   merged into a mixed-source shard.** (Source: item28 nutrition-research brief Fable
   verdict `fable-bench:item28-nutrition-research-2026-07-09`, ADOPT WITH MODIFICATIONS,
   required modification 2.) All Open-Food-Facts-derived fooddb records live physically
   under `data/fooddb/openfoodfacts/` only, each record carries `"source":
   "openfoodfacts"` and `"license": "ODbL-1.0"`. **Attribution:** data sourced from Open
   Food Facts (https://world.openfoodfacts.org), licensed under the Open Database
   License (ODbL) v1.0 (https://opendatacommons.org/licenses/odbl/1-0/). Share-alike
   obligations attach only if this shard is ever redistributed as part of a derivative
   database — not a concern at personal-use scale, flagged here as a future-commercial
   consideration per item 28 part 3, not solved now.

9. **Long-tail (ethnic/home-cooked dish) composition spend is gated on operator pruning.**
   (Source: same Fable verdict, required modification 1.) Haiku may generate a
   *candidate* dish-name list (capped at ≤$0.50 of the $10 Track-2 total), but zero
   composition/estimation spend beyond that list generation may occur until the
   operator/commissioner has reviewed and pruned
   `data/fooddb/long-tail-candidates.md` and confirmed the remainder. See STATE.md's
   BLOCKED-ON-OPERATOR item.

10. **Pure `ai-estimated` long-tail records are capped, not forbidden.** (Source: same
    Fable verdict, required modification 3.) When Haiku's recipe-composition path
    (ingredient-summed from USDA data, provenance `computed`) fails to map a dish's
    ingredients, a pure `ai-estimated` fallback record is allowed, but hard-capped at
    ≤10% of long-tail records emitted, each carrying `confidence` ≤0.5 and a logged
    failed-ingredient-mapping reason. If the composition path fails on more than 10% of
    attempted dishes, the M9 tick must HALT for review rather than paper over the gap
    with estimates.

## Files
**Backing-file unit = code region** (Bench rulings `fable-bench:macrohub-history-details` +
`fable-bench:macrohub-gatec-2026-10-14`, 2026-10-14). `index.html` is a single-file app (inv. 2), so
for Gate A/B "touches backing files" checks, the unit is the code region implementing an invariant,
not the whole file. Regions are identified by section marker or function name, never by line number:
- (a) **Keys** (`// ── Keys`, `// ── Sync settings`, `// ── Settings export/import`, and the
  `call*`/`judge*` provider call sites): inv. 1.
- (b) **Meal store** (`// ── Meal store`: `openMealStore` … `persistCurrentMealIfAny`): inv. 3.
- (c) **Sync** (`// ── Sync adapter`, `// ── GitHub Contents API`, `// ── Automatic sync`, plus the
  on-load `syncNow()` call): inv. 3/7.
- (d) **`<script src>` CDN includes:** the supply-chain surface named in inv. 7's rationale.
- (e) Any creation or modification of an `innerHTML`/inline-handler sink that can receive stored,
  synced, or AI-returned data, wherever it sits, including the escaping/validation helpers
  (`_escHtml`, ingest validators) feeding it. No grandfathering of pre-existing sinks.

A diff inside (a)–(e) trips the LOCKED-touch criterion. A diff outside them does not, even though it
ships in the same deploy. Gate B waivers must name the regions or functions touched.

## Behaviors
<none locked — see the region rule under §Files. Candidates are in PROPOSED below.>

## PROPOSED

1. **Lock the meal data-model/schema module** (`makeMealRecord`, `MEALSTORE_SCHEMA_VERSION`, record
   shape) as a §Files region — `schema_version` is the project's two-way door for future
   photo-recognition compatibility. Awaiting operator ratification (Bench, Gate C 2026-10-14).
2. **Lock the behavior "logged meals are never silently lost/cleared"** (persist-on-estimate,
   tombstone deletes, LWW merge never drops a newer record). Awaiting operator ratification.
   Note: concurrent/overlapping sync is untested — multi-device correctness is UNVERIFIED.
3. **Amend invariant 8:** the Open Food Facts shard IS redistributed (the `macrohub` deploy repo is
   public) under ODbL with an attribution NOTICE; segregation keeps share-alike off the other
   shards. Awaiting operator ratification. (Bench `fable-bench:macrohub-gatec-2026-10-14` (e); not
   legal advice.)

Resolved: former item "cross-device sync architecture and data-placement" — RATIFIED 2026-07-09,
now Invariants item 7; full original text in `~/local-ai/reviews/runlogs/macrohub-item28-m6-sync.md`.
