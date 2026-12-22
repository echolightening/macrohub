# STATE — MacroHub (READ FIRST)

Canonical current state. Item 28 in the commissioner AGENDA (`~/local-ai/AGENDA.md`),
Trailblazer Mode. Full build plan: `~/local-ai/specs/plans/item28-macrohub-plan.md`.

## What this is
A single-file vanilla-JS PWA (`index.html`, no framework/build step) for daily macro
estimation: paste a meal description and/or upload photos/PDFs, four AI providers (Claude,
GPT-5.5, Gemini, Grok) estimate macros in parallel, cross-AI statistics (5m/5m+) synthesize
a conservative ceiling, a "Nourish" summary is generated, and a full session log emails out.
No backend; API keys live in localStorage on-device only. Deploys via GitHub Pages.
Architecture detail: `README.md` §Architecture; setup: `README.md` §Setup.

## Current status (2026-10-14)
Code HEAD: `e7ebdc3` (Gate C hardening pass on top of `25dde6a`). Pushed under Bench verdict 2026-10-14
(`fable-bench:macrohub-hardening`, = Gate B PASS); (c)#7 DONE 2026-11-03 (operator screenshot: fine-grained `mealstorage`, only `macrohub-sync-data`, Contents R/W + Metadata R, no user perms);
Last Fable review unchanged until #7 confirmed. Follow-ups M2–M4: AGENDA item 51. Pipeline: v1d two-stage EXTRACT→JUDGE (frontier models never see images
directly in that path; Claude stage-1 extract call effort-tuned), unchanged since `37acccb`.

Last Fable review: 2026-07-09 @ eb6aa66 — plan authored and critiqued
(`fable-bench:item28-macrohub-plan-2026-07-09`), not yet a code review.

Gate C 2026-10-14 covered eb6aa66..25dde6a, CONDITIONAL — see ~/local-ai/reviews/runlogs/macrohub-gatec-2026-10-14.md

Persistence: meals persist in IndexedDB (M2 onward) and are saved at estimate time; the in-memory
session state (`results`, `histories`, `rawResponses`) is still cleared by `newMeal()`. Keys +
settings are in localStorage (`mk_*`), including the sync PAT and passphrase.

## Progress
**2026-12-10 late — Layout locked to full width (build 10k, LIVE 2026-12-10 22:48 CT, tag `fable-approved-macrohub-wide-2026-12-10`):** operator: the remembered-inset approach still jumped (wide on load, narrow after leaving/returning); decision = always the wide layout. --safe-left/right fixed at 0; the inset refresh + `mh_inset_*` memory script removed (stale mh_inset_* localStorage keys are now unused/harmless). Keeps: minmax(0,1fr) grids, card min-width 0, dvh, header wrap, full-width new-meal bar, build label.

**2026-12-10 — Chipotle sheet + per-meal table selection (Bench `fable-bench:macrohub-chipotle-2026-12-10` ADOPT WITH MODS; build 10j; LIVE 2026-12-10 22:48 CT with 10k, tag `fable-approved-macrohub-chipotle-2026-12-10`):** `CHIPOTLE_SHEET` (25 rows, official US facts chart OCT-2024-US-CK; source PDF kept OUT of this public repo at ~/Projects/health-research/meals/ref/chipotle-nutrition.pdf). Closes the earlier Bench prompt-size follow-up: `sheetRulesFor(text, hasPhotos)` sends only the tables of restaurants the meal text names; photo-only meals get all; unnamed text gets a one-line 'none apply'. `PROMPT_SYSTEM` is now `let`, set in runAll (meal text snapshotted in `_runMealText`) and widened in sendFollowup. Bench mods applied: photos scope confirmed; 'chipotle' flavor-word guard; 'chipolte'; short no-table note; PDF not redistributed. Limitation: name the restaurant in the text when photos show branding. Open: second full-row read vs PDF.

**2026-12-10 — Fable judge fallback fix (Bench `fable-bench:macrohub-fallback-2026-12-10` ADOPT WITH MODS, tag `fable-approved-macrohub-fallback-2026-12-10`, build 10i):** every Claude result since the model update was 'unjudged' — raw view: `400: 'claude-opus-5-5' is not a valid fallback target for 'claude-fable-5-2'`. Bench mod 1 DONE after operator `ant auth login` (2026-12-10 ~10:30): GET /v1/models/claude-fable-5-2 with the server-side-fallback beta header returns `allowed_fallback_models: ['claude-fable-5-1','claude-opus-4-8','claude-opus-5']` (field absent without the beta header). claude-opus-5-5 is not allowed — confirms the 400. The shipped `fallbacks:'default'` routes within this list; claude-opus-4-8 (the intermediate candidate) was valid too. Used the Bench pre-declared contingency instead: `fallbacks:'default'` + header `server-side-fallback-2026-07-01` at judgeClaude and callClaude (server picks a valid target by refusal category; Anthropic's documented default form). Close only after a live judged Claude turn on 10i (Bench mod 2); if the fallback fires, card should show which model judged (mod 3, open).

**2026-12-10 — Remembered side inset (Bench `fable-bench:macrohub-inset-2026-12-10` ADOPT WITH MODS, tag `fable-approved-macrohub-inset-2026-12-10`, build 10g):** operator saw iOS drop env(safe-area-inset-right) to 0 after the photo picker / bottom-swipe app switch (cold load and app-switcher return were correct). --safe-* = max(env(), remembered floor); floor = largest inset seen per `mh_inset_<screen>P|L` (clamped 0–200 on read+write), saved only when two reads 300 ms apart agree (Bench mod 2; resize apply-only). Mod 1: **long-press the build label to reset** (clears only mh_inset_* keys; toast). Mod 3 confirmed: settings export/import use a fixed mk_* key list; no localStorage sweep. Device test (operator): photo-picker return, bottom-swipe return, rotation both ways; no keyboard dismissal/scroll jump from the +300/+1200 ms viewport rewrites.

**2026-12-10 — Header polish + build label (Bench `fable-bench:macrohub-header-2026-12-10` ADOPT, tag `fable-approved-macrohub-header-2026-12-10`):** header wraps instead of squeezing; nowrap labels; visible `MacroHub build 2026-12-10f` label at page bottom. **RULE: bump the build label in every deploy commit** (Bench note: a stale label is worse than none; automate via a pre-push check later). Open Bench notes: confirm wrapped-button alignment on device; spot-check 360–390 px.

**2026-12-10 — Duo layout follow-up (Bench `fable-bench:macrohub-duo-2026-12-10` ADOPT, tag `fable-approved-macrohub-duo-2026-12-10`):** 'new meal' moved to a full-width bar under the header (side status strip covered the header's right end); inline script re-sets the viewport meta after load/resume/orientation so WebKit re-reports safe-area insets (operator saw the right inset only after an app switch). Bench notes applied: base content captured once + pending guard. Open: margin:-12px coupled to header margin (move to class). Post-deploy (operator): cold load clear of the strip within ~1.5 s; no jump/zoom/focus loss; rotate OK. If cold load still ignores the strip, remove the script, keep the button move.

**2026-12-10 — Layout fix (Bench `fable-bench:macrohub-layout-2026-12-10` ADOPT, tag `fable-approved-macrohub-layout-2026-12-10`):** right AI cards overflowed narrow iPhones (`1fr` min-content floor; measured 390 px viewport → right edge 495) → minmax(0,1fr) grids, card min-width 0, left/right safe-area padding, 100dvh, text-size-adjust; plus Bench non-blocking note 2 (`.ai-content` overflow-wrap:anywhere). Note 1 moot (global box-sizing reset exists). Note 3 open: fixed/absolute elements ignore left/right insets. Post-deploy (operator device): right cards fully visible; whether the side status strip still covers content (if so the OS reports no inset → edge-padding setting is the next lever); landscape; hard reload/relaunch home-screen app.

**2026-12-10 — Fix forward after first live meal (Bench `fable-bench:macrohub-fix-2026-12-10` ADOPT WITH MODS, tag `fable-approved-macrohub-fix-2026-12-10`):** Claude lane 400'd (Sonnet 5.5 rejects thinking disabled) -> `thinking:{type:'between_tools'}` in `callClaude` stage-1 and `generateNourish`. Grok 4.7 slow (always reasons) -> operator option 1: keep grok-4.7, `reasoning_effort:'low'`, with one retry without it on 400/422 (Bench mod 1; console.warn when it fires). Waiver (a): callClaude thinking field, generateNourish thinking field, callGrok reasoning_effort + retry. Non-blocking: null-content guard + r.ok check in callGrok; propose LOCKED (a) wording to include generateNourish; drop field or UNVERIFIED comment once Grok behaviour known. Post-deploy (operator): photo meal -> Claude no 400; Nourish entry; time Grok + note fallback warning; if Grok still takes minutes the latency fix failed and Grok model choice returns to operator.

**2026-12-21 — Daily model check (LIVE, build 2026-12-21b, live file identical to 8d77b25; tag `fable-approved-macrohub-modelcheck-2026-12-21`, rollback `pre-macrohub-modelcheck-2026-12-21` @ a5436b1).** Once a local day per provider (on open / return to app), reads the provider's model list and shows a banner for a newer version, a brand-new name, or a retired model. Alert only; never changes a lane. **RULE: any model change must also update `MODEL_WATCH`** (`tools/test_model_check.mjs` fails otherwise). Bench (Fable 5.2, $0): ADOPT WITH MODIFICATIONS; Gate B waiver GRANTED, region (a): fetchModelIds + checkModels. Pending: operator taps "check for new models" on the phone; pass = all four providers named, no banner.

**2026-12-21 — Claude lane Sonnet 5.5 → Opus 5.6 (LIVE 2026-12-22 ~01:17Z, build 2026-12-21a, live file verified identical to 8f45de8; tag `fable-approved-macrohub-opus56-2026-12-21`, rollback `pre-macrohub-opus56-2026-12-21` @ f1e201e).** Operator request. Stage-1 photo/text extract: `claude-opus-5-6`, effort medium, max_tokens 16000, fallbacks default. Nourish text: `claude-opus-5-6`, effort low, max_tokens 6000. Judge stays Fable 5.2. 5.6 has no thinking-off mode (`between_tools` removed). Follow-ups replay text only, so no thinking blocks are resent. A/B on 3 weighed meals, 2 runs each: with weights Opus was within ~2-4% of the panel average, Sonnet ~3-7%; without weights neither was reliable (Opus closer on 2 of 3, worse on the mandi plate). ~$0.03 vs ~$0.015 per photo read. Bench (Fable 5.2, $0): ADOPT WITH MODIFICATIONS, code mod done; Gate B waiver GRANTED for region (a): callClaude stage-1 fetch + generateNourish fetch. After push: operator runs one photo meal and one Nourish entry on the phone.

**2026-12-20 — Dave's Hot Chicken, Olive Mediterranean Grill, Rainbow Cone sheets (LIVE 2026-12-20 ~14:10Z, build 2026-12-20b, live file verified identical to da53d52; shipped with the Einstein/AMC/Rosati's and protein_grams commits below; tag `fable-approved-macrohub-sixsheets-2026-12-20`, rollback `pre-macrohub-sixsheets-2026-12-20` @ 7e49eb7).** Twelve restaurants now. Dave's uses the chain's official chart (the operator's PDF was a fan site). Engine: a null macro = not published, keeps the model's estimate (Olive sat fat/fiber only). All three are named-only. Rosati's slice default only for 16 in = 20; the operator states other sizes when he eats them. Bench (Fable 5.2, $0): ADOPT WITH MODIFICATIONS, all done. Runlog `~/local-ai/reviews/runlogs/macrohub-sixsheets-2026-12-20-*`.

**2026-12-20 — Einstein Bros., AMC, Rosati's sheets (build 2026-12-20a; shipped with 20b above).** Operator asked for every restaurant menu he has provided to be in the app; chat history showed these three missing (167/67/380 rows). Rosati's is sent only when named (`SHEET_NAMED_ONLY`); follow-up text now accumulates so a restaurant named once stays named. Bench (Fable 5.2, $0): ADOPT WITH MODIFICATIONS, all 5 required mods done, plus jumbo-slice and 10 in defaults. Slice question answered (see above). Generator + source PDFs outside this repo: ~/Projects/health-research/meals/ref/. Runlog `~/local-ai/reviews/runlogs/macrohub-threesheets-2026-12-20-*`.

**2026-12-17 — protein_grams + Halal sauce default (LIVE 2026-12-20 with build 20b: `4a45ce3` + `5b06e69`).** Optional per-item `protein_grams` = operator's Excel method (second weight scores protein + fiber only; ignored unless 0.5-2x of grams; judge cannot change it). Halal Guys unnamed 'sauce'/packets = hot sauce; white sauce only when named. Bench (Fable 5.2, $0): ADOPT WITH MODIFICATIONS, all mods done. Runlog `~/local-ai/reviews/runlogs/macrohub-proteingrams-2026-12-18-*`. Needs `/commissioner` to push + tag `fable-approved-macrohub-proteingrams-2026-12-17` (rollback tag `pre-macrohub-proteingrams-2026-12-17` @ 7e49eb7).

**2026-12-16 — Subway sheet LIVE** (`d9545a3` + `6e83ee4`, commissioner push 2026-12-16 ~07:55Z, tag `fable-approved-macrohub-subway-2026-12-16`, rollback tag `pre-macrohub-subway-2026-12-16` @ cee8f1a; live site confirmed serving build 2026-12-16a). Operator request: Subway orders always built from ingredient rows (PDF BREADS & INGREDIENTS, US Oct 2026; 60 rows; no whole-sandwich rows), source PDF outside repo at ~/Projects/health-research/meals/ref/subway-nutrition.pdf. Bench (Fable 5.2, $0): ADOPT WITH MODIFICATIONS; both required mods done (double meat footlong/wrap = 4; row count 60). Runlog `~/local-ai/reviews/runlogs/macrohub-subway-2026-12-16-*`. Test meal: 6" multigrain + 2x teriyaki chicken + spinach/tomato/cucumber = 425 kcal, P41.

**2026-12-14 — OpenAI Astra 6.2 → 6.3 LIVE** (`8061a21`, commissioner push 2026-12-14 ~13:16Z, tag `fable-approved-macrohub-astra63-2026-12-14`, rollback tag `pre-macrohub-astra63-2026-12-14` @ c5edaae; live site confirmed serving build 2026-12-14a + `gpt-6.3-astra` ~1 min after push). Follow-up build **14b** (`2a2ede7`, tag `fable-approved-macrohub-astra63-label-2026-12-14`, Bench ADOPT): the GPT card header was hard-coded 'GPT-6.2' in HTML; now 'GPT-6.3'. Bench note: that header is still hard-coded, so update it on every OpenAI model swap (or derive it from AI_CONFIGS.label). Operator request. Direct door `callOpenAI` and `judgeOpenAI` now `gpt-6.3-astra`; stage-1 extractor stays `gpt-6.2-sol`; label GPT-6.3. Same Chat Completions endpoint, `reasoning_effort:'low'` allowed, same $8/$40 price (OpenAI model docs, 2026-12-14). Bench (fresh Fable 5.2, subscription $0): **ADOPT**, runlog `~/local-ai/reviews/runlogs/macrohub-astra63-2026-12-14-*`. Post-deploy check: one direct and one two-stage (judge) meal on build 14a; on API error, fix forward per the 2026-12-10 directive.

**2026-12-10 — Model update LIVE** (`8eccf5b`, commissioner push 2026-12-10 ~13:05Z, `fable-approved-macrohub-model-update-2026-12-10`; live site confirmed serving the new IDs ~90 s after push). **Operator directive 2026-12-10: if a lane fails, do NOT roll back models — diagnose the cause and fix forward** (supersedes the Bench's revert rule; fixes still go through a brief + Bench). Detail: (local branch `model-update-2026-12-10`, NOT pushed, awaiting Bench review: touches LOCKED region (a) call/judge sites):** Claude `claude-fable-5`→`claude-fable-5-2` (fallback `claude-opus-4-8`→`claude-opus-5-5`); OpenAI `gpt-5.5`→`gpt-6.2-astra` (lane + judge; label GPT-6.2); Gemini `gemini-3.5-flash`→`gemini-4-carbon`; Grok `grok-4.3`→`grok-4.7`, Grok `max_tokens` 1500→8000 (HYPOTHESIS: 4.7 reasons and could exhaust 1500; untested). Second commit: stage-1 extractors `claude-sonnet-5`→`claude-sonnet-5-5` and `gpt-4o`→`gpt-6.2-sol` (now `max_completion_tokens:16000`, `reasoning_effort:'low'`); Nourish helper `claude-sonnet-5`→`claude-sonnet-5-5` with `thinking:{type:'disabled'}` added (HYPOTHESIS: guards the 800-token cap against adaptive thinking). Gemini: operator chose Carbon over Neon (Neon ran highest in the operator's own panels). IDs from public docs 2026-12-10; Google lists `gemini-4-argon` as its top Gemini API model — operator chose Carbon. Bench `fable-bench:macrohub-model-update-2026-12-10` (fresh Fable 5.2): ADOPT WITH MODIFICATIONS; region (a) waiver for model strings, fallback model strings, token-cap/reasoning params and the Nourish thinking param in `callClaude`, `judgeClaude`, `callOpenAI`, `judgeOpenAI`, `callGrok`, `callGemini` (model segment of the URL path only; host unchanged) and `generateNourish`. Blocking items: (1) rollback tag `pre-macrohub-model-update-2026-12-10` @ 44a90c6 — closed; (2) `gpt-6.2-sol` Chat Completions support per OpenAI's 'Using GPT-6.2' guide (Astra and Sol both supported) — closed; (3) no old IDs left except a comment — closed; (4) no service worker exists — closed; (5) brief corrected in runlog — closed. Expect higher latency/cost on the OpenAI extract (was non-reasoning gpt-4o at 1,500 tokens; now reasoning Sol, 16,000 cap, effort low). Non-blocking follow-ups: empty-content guard in `callGrok`; watch Gemini truncation (maxOutputTokens 8000 with Carbon thinking=medium); confirm or refute the two HYPOTHESIS items after the first live meal. Verified: sheet tests pass, inline script parses. NOT verified: live API calls (keys only in operator browsers).

**2026-11-02 — Restaurant sheets (committed `dddd3bb`; Bench deploy ADOPT WITH MODS + region-(a) waiver 2026-11-03, `~/local-ai/reviews/runlogs/macrohub-restaurant-sheets.md`; follow-ups 1–3 non-blocking; LIVE 2026-11-03 at `a3ee7ac`, operator push, Pages build success, mocked 4-lane run passed on the live URL):** Poke House, The Halal
Guys and Fogo de Chão use published tables instead of model estimates, only when the restaurant is named or branded.
`// ── Restaurant sheets` in `index.html` holds `POKE_SHEET`, `HALAL_SHEET` and `SHEET_RULES` (appended to
`PROMPT_SYSTEM`). Models return `sheet` + `multiple`/`grams`; `applyRestaurantSheets()` in `runAI` overwrites
macros and totals, and `reconcileSheetJudge()` rejects judge changes. Outside LOCKED regions (a)–(e).
Halal follows the operator's `halal guys.xlsx`: Small-platter rows, logo row for all but protein, protein
from the non-logo row, calories/fat/satfat/carbs rounded up, protein/fiber down. The site does not define
the logo. Sauces and toppings were added from the same official table (not in the sheet); sides, desserts
and drinks fall back to estimates (the official wings/dessert rows look wrong). Poke Ahi Tuna and Salmon
macros contradict their printed calories, so by operator decision (2026-11-02) both rows are NOT as printed:
everything is 2x the printed value except protein, 0.75x. The xlsx still has the printed numbers.
Stored items still say `provenance: 'ai-estimated'` because `makeMealRecord` is in LOCKED region (b); the item
name carries `[... sheet]`. **Fogo de Chão (2026-11-03)** from `Fogo_de_Chao_Nutrition2.xlsx`, calories ONLY
(Fogo publishes no macros): `FOGO_SHEET` locks calories; each model estimates the other macros, scaled to sum
to the sheet calories (4/4/9), labelled `macros est.`. Operator chose this over calories-only. Cucumbers use the
tracker tab's 10 kcal (sheet says 0); the tracker's two `(est.)` rows (Charred Corn, Ribeye ~5oz) are included.
Prompt is now ~13.5k chars per call. Diff is past the 400-line Gate B threshold: a push needs a Bench review.
**Follow-up 2026-11-03 (first phone meal):** Claude/GPT/Gemini applied the Poke sheet exactly (805.8 kcal);
Grok used table numbers but omitted `sheet`/`multiple`, so code never took over. Fix: `SHEET_SHAPE_NOTE` appended to
every JSON-shape prompt. Claude lane showed "unjudged"; HYPOTHESIS, UNPROVEN: judgeClaude `max_tokens` 1200 too small,
raised to 4000 (Bench region-(a) waiver for that literal only). A judge failure now records its reason in the raw ↕
view (`stage: 'judge failed: …'`, kept out of prose so the email log and Nourish stay clean). CONFIRMED on the operator's
phone 2026-11-03 (same bowl, `2fcb11c` live): all four lanes tagged every item and returned exactly 805.8 kcal, Claude
no longer "unjudged". The 1200→4000 raise coincided with the fix; the cause stays inferred. If "unjudged" recurs,
read the raw view's reason first. **Five Guys (2026-11-03)** from the official US guide PDF (Sept 2026), full macros, `FIVE_GUYS_SHEET` (73 rows): supplier
duplicates merged conservatively (max cal/fat/satfat/carb, min fiber/protein); "<1" = 0.5 fat/satfat/carb, 0 fiber/protein;
second "Mini Five Guys Style" row taken as Mini Cajun; patty calories exceed their macros (302 vs ~217), kept as printed.
Prompt now ~19.3k chars: Bench says the prompt-size follow-up is DUE before a fifth sheet. Sheet edits need a matching edit to these constants. Tests:
`node tools/test_restaurant_sheets.mjs` (expected values from the operator's xlsx files); mocked 4-lane run in
headless Chrome; real-model tagging checked on Haiku only, not on the four production models.

**2026-10-14 — Gate C hardening pass (local commits after `25dde6a`, awaiting Gate B + deploy verdict):**
meal_id validated (`/^m_\d+_[a-z0-9]+$/`) at sync ingest and render, History inline handlers replaced with
delegated `data-*` listeners; every stored/synced/AI value reaching innerHTML escaped or number-coerced;
syncNow validates/coerces ingested records and refuses a plaintext remote envelope when local encryption
is on; macros coerced to numbers at makeMealRecord/parseResponse; `@emailjs/browser` pinned to 4.4.1 and
SRI added to both CDN tags; ODbL NOTICE added for the Open Food Facts shard. Region ruling: the unit for
LOCKED touch checks is the code region, not the file (LOCKED.md §Files; Bench rulings
`fable-bench:macrohub-history-details` + `fable-bench:macrohub-gatec-2026-10-14`). Run log:
`~/local-ai/reviews/runlogs/macrohub-gatec-2026-10-14.md`.

**2026-10-14 — History "details" view (live, `641fd62`+`25dde6a` — `641fd62` was the details view, `25dde6a` the Bench mods: `_escHtml` + numeric coercion in `_fullMacroLine`):** expanding a History row
(button renamed edit -> details) shows the full entered text, logged time, all 6 macro totals, and
untruncated items with all macros; user/AI text HTML-escaped, macro values number-coerced. Bench
ADOPT WITH MODS (`fable-bench:macrohub-history-details`), headless-Chrome click-tested local + live.
Run log: `~/local-ai/reviews/runlogs/macrohub-history-details.md`. Gate C review: done, CONDITIONAL (line above).

**Fixes 2026-07-10 (operator-reported live, all pushed):**
- `9e7b1d8` — Encrypt-payloads checkbox was genuinely dead (CSS `-webkit-appearance:none` meant
  for text inputs was also zeroing out the checkbox). Already committed locally by a prior
  session but never pushed; pushed now.
- `e5e990f` — a meal only persisted to IndexedDB on "+ new meal", not when estimated — so syncing
  right after logging a meal correctly (if confusingly) reported "0 meals synced". Now persists
  at the end of `runAll()`/`sendFollowup()` too.
- `033f9b4` — custom scale-factor input (any number, e.g. 1.75x) alongside the existing
  0.5x/1.5x/2x presets, whole-meal and per-item.
- `4001f10` — **sync is now fully automatic**, no button required: debounced (2.5s) on any
  meal add/edit/delete, a 5-min visible-tab safety net, and an immediate pull on page load.
  Found+fixed a real latent bug while wiring this up: the merge logic was purely additive with
  no concept of deletion, so a hard-deleted meal would've been silently resurrected by the very
  next auto-sync. Fixed via tombstones (`deleteHistoryMeal` soft-deletes, `listVisibleMeals()`
  hides them from the UI, `listMeals()` stays raw for the sync merge to see). Verified live with
  a mocked GitHub API across two simulated devices, not just read as a diff.

**M2 DONE 2026-07-09** (`ed01e1f`): meal data model + storage layer (IndexedDB, local-first).
`newMeal()` now persists via `persistCurrentMealIfAny()` before clearing — closes the
"no meal persistence" gap above. Fable checkpoint ADOPT WITH MODIFICATIONS
(`fable-bench:item28-m2-schema-checkpoint-2026-07-09`) — required fix (stable `meal_id`
across retries, prevents duplicate records) applied same commit sequence.
**M3 DONE** (`507dd66`): browse-by-date History panel — date-grouped, searchable, reuse
(pulls a past meal into the input), delete.
**M4 DONE** (`8022c8c`): per-component quantity presets (0.5x/1.5x/2x per item) + whole-meal
scaling (1.5x/2x), both distinct mechanics per the plan. Not yet browser-tested end-to-end
by a human — JS syntax verified, logic reviewed, `index.html` opened locally for a visual
check, but no automated/manual click-through confirmed yet.
**M5 DONE (absorbed into M3):** confirmed 2026-07-09 — M3's History panel already shipped
reuse (`reuseMeal()`, pulls a past meal into the input) and search (`history-search` input +
`_mealMatchesSearch`). No separate M5 commit was needed; STATE.md's M3 note above already
said this, re-verified before starting M6/M7 work.
**M6 DONE 2026-07-09 (operator gate, ratified):** operator explicitly RATIFIED (live
confirmation, commissioner session) the cross-device sync data-placement decision — see
`LOCKED.md` invariant 7. Closes AGENDA's `macrohub-locked-review-2026-07-09` blocker.
**M7 DONE (sync implementation, built 2026-07-09, PAT in live use; meals synced live 2026-10-14 per operator):** GitHub-repo adapter —
private repo `echolightening/macrohub-sync-data` (separate from this deploy repo), Web Crypto AES-GCM
default-ON (PBKDF2-derived key, salt/IV in the blob), LWW merge by `updated_at` per `meal_id`, tombstone
deletes, single overwritten `meals.json`, "Sync (optional)" settings panel. The operator PAT is configured and
syncing live. **Multi-device (phone + laptop) verification: UNVERIFIED** — a mocked two-device test exists
(4001f10), but no real two-device round-trip is recorded, and concurrent/overlapping sync is untested.
Operator follow-up (Bench c#7): PAT must be fine-grained and scoped to `macrohub-sync-data` only; rotate
a classic repo-scoped PAT first. Detail: `~/local-ai/reviews/runlogs/macrohub-item28-m6-sync.md`.

**M8 DONE 2026-07-09 (nutrition-database bulk ingest, Track-2):** 82,204 records in 6 shards under
`data/fooddb/` (USDA x4, Open Food Facts [ODbL, segregated, has a NOTICE], MenuStat), re-runnable ETL in
`scripts/`, 158-dish long-tail candidate list. M9 stays BLOCKED ON OPERATOR (prune
`data/fooddb/long-tail-candidates.md`, create `data/fooddb/.longtail-candidates-approved`); launchd plist
written, NOT installed. M10 gate text: judge against "a useful personal seed with a documented growth path",
not "largest practical dataset". Shard table, caps, MenuStat deviation, spend notes, and the full build log:
`~/local-ai/reviews/runlogs/macrohub-item28-m8-nutrition.md`. Invariants: LOCKED.md 8/9/10.

## Next steps (item 28 plan)
M1 → M2 → M3 → M4 → M5 (done, see above) → M6 (done) → M7 (done, PAT live; multi-device
UNVERIFIED) → **M8 DONE** (bulk ingest, see above) → **M9 BLOCKED ON OPERATOR**
(review/prune `data/fooddb/long-tail-candidates.md`, create
`data/fooddb/.longtail-candidates-approved` to clear the gate, then build
`scripts/longtail_composition.py` and install the launchd job) → M10 close-out (judge
against the "useful personal seed with documented growth path" gate text above, not
"largest practical dataset"). Full milestone table + Fable checkpoints: the plan file
above.

## Stored-meal schema (BUILT in M2 — item 28 plan §1 Q3)
Item fields extend today's `{name, cal, pro, carb, fat, satfat, fiber}` with optional
`fooddb_id`, `provenance` (`ai-estimated | usda | label | user-edited`), `confidence`,
`image_refs[]` (empty for now); top-level `schema_version`, `meal_id`, `logged_at`.
