# Version 2.3.0 verification

Tested locally on Linux with Node.js 24.24.0 and Playwright 1.66.1. This revision includes the coin filter wording from the development branch and the corrections made before the 2.3.0 release. Run both pull request jobs and check the merged main commit before publishing.

| Check | Result |
| --- | --- |
| Standalone HTML | SHA-256 `757a0ce9ac1657cd6f10de2fe9932133ec5507bff17062d41630237923e7aced`. A clean installation reproduced the same file byte for byte. |
| Jest | 2,072 passed in 67 suites. The configured coverage scope reached 100% for 3,887 statements, 2,157 branches, 779 functions and 3,430 lines. |
| CRAP | 775 functions. Maximum 14, threshold 15. |
| Tooling | TypeScript, ESLint, Prettier, 62 publishing and CI checks, 20 documentation tests and 10 risk tests passed. TypeDoc built the reference from 181 source modules. |
| Garrison checks | 10,148 synthetic round trips across Gold and RttR snapshot versions 9, 14 and 15. The military batch matrix passed 106,574 previews. |
| Browser suite | 930 passed, 186 per profile. No skips or retries. Chromium, Firefox, WebKit and the Pixel 7 and iPhone 13 profiles ran on Linux. The separate offline WebKit selection suite passed all 30 cases. |
| Illustrated guides | Eight languages, five localized images per guide. The current images show the aligned counts and filters. |

## Keyboard behavior and accessibility

- When the zero filter is active, change an original zero to 11 and restore it with Escape. The disappearing row must return focus to the search box and select its current query. The [Gold and RttR tests](../tests/e2e/finder.spec.ts) type a new query without clicking or targeting the input, then turn the filter off and verify the restored zero. If the row remains visible, the quantity stays selected instead.

- In [Find stock](../tests/e2e/finder.spec.ts), type 200, press Escape, then type 12 without moving the caret. On the first 2.3.0 build the Gold example showed 2212 and the RttR harbor showed 2012. The regression tests check 12 both on screen and after reopening the downloaded copy. A second case hides unchanged zeros, searches for a missing item and checks the filter and visible rows when results return.
- On a [military batch](../tests/e2e/military-batch.spec.ts), hold Enter on Apply. The watchtower keeps its four coins after focus moves to Undo. Release Enter and press it again to return to two coins. The four search and batch cases reproduced the original defects in all three desktop engines.
- After [choosing several files](../tests/e2e/opening.spec.ts), the first available slot takes focus. Tab and Enter let the player choose the next one. A language change alone leaves the focus in place.
- Use Tab to reach the recruit selector in the example watchtower at (58, 12). Two ArrowDown presses used to increase the roster from 4/6 to 6/6 in Firefox. With this fix the count and change history stay untouched. Only confirmation commits the edit. The [roster scenarios](../tests/e2e/roster.spec.ts) check the accessible description and the resulting status. The [component tests](../tests/unit/ui/posts.test.tsx) check both rank names in eight languages. These checks cover the accessibility tree and the rendered text. Speech output was not tested.

## Layout

[Control alignment](../tests/e2e/control-alignment.spec.ts) compares the center of the actual text in each review count with the total above it. The tests cover the three views, narrow and wide layouts, single and double digits, and the alignment of the two menus with all five military filter buttons. The Czech check at 1,440 CSS pixels failed on all five profiles in the original [PR run](https://github.com/hylmarj/settlers2-savegame-editor/actions/runs/53024739733). The five buttons needed about 636 pixels with DejaVu Sans. Reserving 220 pixels per menu left just 606 for the group. With the new menu widths, the measured top offset fell from 56 pixels to zero in all five profiles. A dedicated regression case reserves 640 pixels for the group so even a machine with narrower fonts exercises this constraint. The checks still allow at most one pixel of misalignment. A separate layout sweep covered eight languages, four viewport widths (1,100, 1,140, 1,280 and 1,440 CSS pixels) and five profiles.

## Stock and export compatibility

The finder scenarios compare the complete Gold and compressed RttR downloads with independently prepared bytes. They also cover invalid input hidden by a player change, harbor reservations, undo after a filtered restore, unavailable add-ons and all eight interface languages at 320 CSS pixels.

The local comparison used two real DOS saves and one RttR save in Chromium, Firefox and WebKit. Each baseline export increased one boards quantity by seven. The revised editor first changed a zero coin count to 11, restored it with Escape under the zero filter and accepted a replacement query without a click. After the same boards edit, all nine exports matched the baseline byte for byte. Reopening checked the boards and coin counts. A separate DOS inventory check exercised 976 fields across all 16 inventories of the two files in each engine.

No private saves are included. These checks did not launch either game or run on physical phones. Earlier engine acceptance results below belong to their original versions.

# Version 2.2.0 verification

The baseline is [2.1.1](https://github.com/hylmarj/settlers2-savegame-editor/releases/tag/v2.1.1), Git tree `aaadd28a0e55de5f183d7dd17888e44c6a30b851`. These results are local to Linux with Node.js 24.24.0 and Playwright 1.66.1. Check the pull request and the merged commit in GitHub Actions before release.

## Local checks for 2.2.0

| Check | Result |
| --- | --- |
| Offline editor | SHA-256 `bd190f36036a2f3cbea85ef8d6d9276034646f549b7a5c3696640dd3978b896b` |
| Jest | 1,925 tests passed in 63 suites. Statements (3,488), branches (1,875), functions (681) and lines (3,078) reached 100% in the configured scope. |
| CRAP | 678 measured functions. Maximum 14. The gate now rejects scores above 15. Boundary tests exercise 15 and 16. |
| Tooling | TypeScript, ESLint, Prettier, TypeDoc, 62 publication and CI checks, 20 documentation tests and 10 risk tests passed. |
| Military operations | 10,148 synthetic garrison round trips across Gold and RttR 9, 14 and 15. The separate batch matrix checked 106,574 previews. |
| Playwright | 825 tests passed without skips or retries, 165 in each of Chromium, Firefox, WebKit and the Android and iOS profiles. The separate offline WebKit check passed all 30 cases on Linux. |
| Guides | Eight languages, four illustrations per language. The tests compare the selected files and image digests. The localized changelog and separate Czech release instructions were exercised offline at 320 and 1,280 CSS pixels in Chromium, Firefox and WebKit. |

## Windows test report and contrast regression

The first 2.2.0 package stopped after one failed check on Windows. The current configurations limit Windows to one worker and set no failure count limit. Both keep retries at zero. The application and download names are unchanged.

- In a Linux Firefox reproduction, increasing a native selector from 180 to 550 CSS pixels changed the old measurement from 11.70 to 3.23 with the same Czech caption and colours. The test now reads the painted pixels in the caption area after fonts load. A separate control checks narrow and wide fields, faint text and invisible text. The application threshold remains 4.5.
- In an isolated checkout, the test driver deliberately failed a pre-build check and two out of six Firefox cases. The last case ran. The driver reported both failed stages, listed both browser failures, and exited with status 1. Separate checks exercised timeouts, an interrupted worker and cases that never started.
- PowerShell 7 on Linux exercised the incremental patch over the first staged 2.2.0 package and the full patch over 2.1.1 in disposable repositories. Both paths produced the same staged files. This did not push a branch. Native Windows rendering still needs the Windows job in GitHub Actions.

## Comparing bulk edits with the old writer

The comparison took a fresh copy of the input for each operation. Each nonempty batch from the new document was replayed as individual post edits in 2.1.1. The check compared every byte, opened the result, inspected the changed fields, undid the entire batch in one step and rejected the old preview. All 140 pairs of exports matched, covering 3,215 post changes in total. This checks compatibility of shared operations. The independent matrix checks the selection and quantities.

## Game files

- **Gold Edition 1.51.** In each of three browser engines, the offline editor exercised all 3,355 inventory fields in 55 buildings across eight saves. A separate table reader and the [reference inventory](../tests/fixtures/goldWords.ts) determined expected values. Each of the 24 downloads matched the full expected file and reopened successfully. Run `npm run test:saves -- /path/to/copies` after building to exercise your own saves.
- **DOSBox.** Distinct values identified all 25 civilian slots in the personnel display. The test edited 125 counts at a headquarters and four warehouses. All 125 matched before starting the game. After loading, playing, saving in another slot and reloading, 124 still matched and the pack donkey count at headquarters had risen from 160 to 162. The game continues to recruit and dispatch units.
- **Combined Gold edits.** A second test used the offline HTML and the owner filter on a game with 40 posts belonging to the selected player. No verified post had room to recruit. The conversion promoted 101 residents in 36 posts to give 126 generals. A total of 71 coins went to 35 posts, and six delivery switches changed. The same file set 126 builders and 147 pack donkeys at headquarters. After the simulation saved to a new slot, the file still held 126 generals and 126 builders. The total resident count rose from 126 to 127, coins from 81 to 82 and donkeys from 147 to 149. DOS 1.51 reopened that slot successfully.
- **Return to the Roots.** The original snapshot 15 game had Leather Economy disabled. The [native probe](native-military/README.md) used the engine to enable it on a separate copy. Nine cases passed two native reloads and 1,000 game frames each. A derived snapshot 14 variant passed the combined case. See [RttR military verification](rttr-military.md) for the conversion and limitations. Across three browser engines, nine offline downloads matched the corresponding reference outputs for stocked posts, incoming armor and equipped soldiers. The game library also loaded and simulated these edits.
- **Scope.** The mobile projects emulate browsers. Physical phones and Windows are separate checks. No personal saves, commercial game assets or engine binaries are included.

## Archived verification for 2.1.1

The baseline is [version 2.1.0](https://github.com/hylmarj/settlers2-savegame-editor/releases/tag/v2.1.0), Git tree `8f7920d80b51bba922b51c48ba32609fe30e9f15`. The update changes the workspace and release history. Both save formats use the same readers and writers as 2.1.0.

## Local checks for 2.1.1

Four regression cases failed on the original workspace with the new assertions. They cover an empty table, two unreadable tables and a filter with no results. After the fix, the workspace shows the relevant message and a full-width review. Help still explains the map in all eight languages. Clearing the filter restores the details, and returning to storage preserves a pending change even if the military table is unreadable.

| Check | Result |
| --- | --- |
| Offline editor | SHA-256 `281d5692be812164496b92f4f11f26cc24d93b9dea53845b213ee0957da95239` |
| Jest | 1,769 tests in 60 suites passed. Coverage reached 100% for statements, lines, branches and functions in the configured scope. |
| CRAP | 616 functions checked. Highest score 15, limit 30. |
| Tooling | TypeScript, ESLint, Prettier, API generation, 55 publication and CI tests, 20 documentation tests and 8 risk analysis tests passed. |
| Rosters | All 10,148 synthetic garrison round trips passed across Gold and RttR snapshots 9, 14 and 15. |
| Playwright | 80 selected military, layout and help checks plus all 55 publication checks passed without retries on Linux. Each of Chromium, Firefox, WebKit and the Android and iOS profiles ran 27 checks. |
| Real saves | The offline storage test checked two Gold saves with 16 inventories and 576 fields in each of Chromium, Firefox and WebKit. |

These are targeted browser results with Node.js 24.24.0 and Playwright 1.66.1. Run the full suite before release and check GitHub Actions for the PR and the merged commit. The game clients were not run again for this UI fix.

## Archived verification for 2.1.0

The comparison baseline is [version 2.0.3](https://github.com/hylmarj/settlers2-savegame-editor/releases/tag/v2.0.3), Git tree `9e7534b3c438002812bc5aece2540b577f5f321a`. Results for that release are archived below. Local checks do not replace the required GitHub Actions runs on the pull request and merged commit.

## Local checks for 2.1.0

The release candidate was built on Linux with Node.js 24.24.0 and Playwright 1.66.1. The source archive was unpacked into an empty directory. A clean install from the lockfile and a production build reproduced the offline HTML and the complete generated site byte for byte.

| Check | Result |
| --- | --- |
| Offline editor | SHA-256 `fed43c41c63ea94dae5409cac81f3ca7b6db51e0f08da04083469dcf0b89fd7e` |
| Jest | 1,769 tests in 60 suites. All 3,248 statements, 2,871 lines, 1,668 branches and 619 functions covered in the configured scope. |
| CRAP | 616 functions checked. Highest score 15, limit 30. |
| Tooling | TypeScript, ESLint, Prettier, API generation, 55 publication and CI tests, 20 documentation tests and 8 risk analysis tests passed. |
| Rosters | 2,537 nonempty garrisons for DOS 1.51 and each of RttR snapshots 9, 14 and 15. All 10,148 synthetic exports were reopened and restored. In Gold the test also compared every byte of the modified and restored files. |
| Playwright | 775 of 775 passed in one Linux run with three workers and no retries. Chromium, Firefox, WebKit and the Android and iOS profiles each ran 155 scenarios. The mobile profiles are emulated. Windows and live Actions checks remain separate. |
| File selection | All 30 cases in the separate WebKit selection suite passed on Linux with one worker. |
| Real saves | Four Gold inputs passed the offline storage checks in Chromium, Firefox and WebKit. All nine exports in the three additional HQ cases matched the earlier candidate byte for byte. All three engines wrote the same RttR snapshot after editing stock and three posts, then reopened it. |

### Rank layout and import regressions

With Linux fontconfig limited to DejaVu and Liberation families, the previous
HTML failed seven of ten profile and width combinations in the two rank
tests. The French Gold rank needed up to 283 CSS pixels in a field about
267 pixels wide. The Russian RttR rank needed 281 pixels in a 278-pixel
field. The native rank selector now requests regular weight at 1 rem.
The same tests passed on all five profiles without changing the one-pixel
tolerance. An extra check measured every rank option in both games at 320
and 1,100 pixels in all eight languages on those profiles.

The offline editor opened a private Gold file with 54 verified posts in
each desktop browser engine. A fresh copy with a mismatched occupancy count
displayed a warning and no military total. Another copy with one invalid
capacity showed 53 verified posts and a partial import warning. All seven
inventories remained available in each case. Increasing the board count
from 216 to 217 changed one byte and preserved the malformed data.
The [browser tests](../tests/e2e/military-import.spec.ts) use synthetic
records so the same failure modes can run in public CI.

The in-game observations below belong to the development of 2.1.0.
The final layout and diagnostic changes were retested in the editor and
by comparing exported files. They did not change the writers.

### Counting available troops and reserved places

In Gold, a short HQ reserve can account for an apparent loss of one soldier when the game resumes. The [reserve tests](../tests/unit/core/goldReserve.test.ts) exercise all 256 packed values for every rank. An independent check compared all output bytes, including unchanged targets and unrelated buildings. In the native game two same-player headquarters kept 100 and 200 available soldiers of each rank respectively, including after a further save and reload. A separate position sent privates from headquarters to a fortress after play resumed. No editor can promise constant inventory while the simulation runs.

A watchtower with four residents, two claims and one shipment allowed four residents and three coins locally. One more soldier arrived. The remaining claim stayed recorded even though no corresponding soldier was identified. A second tower without claims accepted six soldiers and four coins. The [technical notes](gold-military.md) distinguish observed counts from inferred assignments.

### Native RttR checks

The follow-up check ran 18 native simulations for 1,000 frames each. It compared 123 changed military records, 540 paired inventory rows and 324 player totals. The saved state was checked after reloading both before and after the simulation. The observed soldier and coin limits were 2 and 1, 3 and 2, 6 and 4, and 9 and 6. The test covered a native watchtower continuation as well as native snapshot 9 and 14 cases. An older cross-version sample using an unknown add-on could not be opened by the legacy snapshot 14 executable even before editing. The snapshot 14 comparison used a game created with that same executable.

The three desktop browsers produced identical SAV bytes for a mixed edit with 100 privates, 200 generals and 100 coins at one headquarters. The engine read those values on load. Later, the simulation moved troops out of an overstaffed guardhouse. Headquarters reserve refresh and real deployments belong to the game. The RttR writer did not change in this correction.

### Earlier engine checks on the same release line

One private game contained 16 posts across two players. The offline editor produced a combined warehouse and military change, then a smaller garrison in a second download. Chromium, Firefox and WebKit produced identical bytes for each step. The [native probe](native-military/README.md) loaded each of the six downloads, saved and reloaded the position, advanced 1,000 game frames, then saved and reloaded it again. The inspection covers identities, homes, ranks, health, event links, stock and player totals. The simulation runs without an interactive client or newly attached AI controllers.

A separate stress check changed all 16 posts, then reduced each to one general. Each copy ran for 5,000 frames. A delivery check started with no coins in the post and a coin available at headquarters. With deliveries enabled, the engine ordered a coin and promoted a private. With deliveries disabled, the private kept the original rank. When checking an export, inspect it immediately after loading. Promotions, reassignment and active orders can legitimately change the position once play resumes.

Separate native checks exercised snapshots 9, 14 and 15 across the four building types. The published probe targets the snapshot 15 API. The exhaustive roster test above uses the TypeScript codec. Only selected game states ran in the engine.

### Multiple headquarters

Both native engines created extra headquarters on unclaimed land. Chromium, Firefox and WebKit opened each resulting save offline, applied different board counts at the same player's headquarters, downloaded the result and reopened it. For each game the three downloads were byte-identical.

- **RttR**. The engine at `ae98f3f4` loaded a single-player game and initialized building quality. [Cheats::placeCheatBuilding](https://github.com/Return-To-The-Roots/s25client/blob/ae98f3f488e688a8d0826e9306087fd374a3c23e/libs/s25main/Cheats.cpp) placed two extra headquarters. The engine saved and reloaded all three, then ran 1,000 frames. A separate run loaded the browser export. The three stocks of 123, 234 and 345 boards survived immediate and post-simulation reloads. The second player had a separate headquarters. Synthetic tests also exercised multiple headquarters in compressed and raw snapshots 9, 14 and 15. The [optional probe](native-military/README.md#reproduce-a-save-with-multiple-headquarters) repeated the placements and verified the warehouse and player deltas. Native placement was tested on this engine revision.
- **Gold**. [WINTER](https://settlers2.net/guides/cheats/) placed another headquarters in an unlimited game. Both same-player inventories went from 216 and 44 boards to 271 and 432. The other player retained 123. A paused load and save in DOS 1.51 preserved all three quantities. After the simulation ran the counts were 273, 432 and 124 respectively. A further native reload preserved those updated amounts. A separate test changed only the second headquarters, including its coins and generals. See the [link and inventory checks](gold-military.md#multiple-headquarters-in-gold).

## Gold Edition military and storage checks

Four private DOS files were examined with a separate table reader and the TypeScript decoder. Counts below cover all players, in file order within each sample. The four type columns refer to completed posts.

| Storage buildings | Barracks | Guardhouses | Watchtowers | Fortresses | Inside | Places claimed beyond residents | Coins inside | Coins ordered |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 14 | 15 | 38 | 12 | 6 | 78 | 2 | 4 | 62 |
| 6 | 6 | 38 | 6 | 4 | 138 | 54 | 3 | 26 |
| 5 | 2 | 33 | 6 | 11 | 68 | 37 | 16 | 19 |

All 177 garrison records had matching structure links, entrance owners, soldier capacities and rank sums. Of 107 coin orders, 20 referenced shipments. Every referenced goods record contained a coin. The [Gold format notes](gold-military.md) describe the delivery bit, owner counters and the scheduler. Among these 177 posts, 170 allowed changes to residents, ranks and coin stock. Six were empty and one was in a transitional state. Of the 170 occupied and verified posts, 19 had requests routed through a harbor. Those switches stayed locked. An independent comparison checked all bytes in 608 single-post exports, including changes to each available delivery switch.

The two versions agreed on the map and all 972 storage values across 27 inventories, including eight headquarters. Six storage batches per save covered zero, one, 9,999, varied amounts and individual changes to the first and last fields. Of 24 exports compared to 2.0.3, 17 were identical. Seven differed only at 43 independently predicted low nibbles of HQ reserve bytes across those runs. All 240 per-rank checks preserved the upper nibble. Reopening each export also confirmed 1,062 unchanged post records across the six batches.

### Running Gold Edition 1.51 in DOSBox

Only two input slots had complete companion files. The engine ran on separate disposable copies. The three browsers produced identical mixed storage and military downloads for each of these slots. The game loaded each edited file and saved to another slot while paused. An independent reader confirmed all post counts, ranks, orders and coins before the game advanced. Both games then ran, saved, reloaded and saved again. The observations after resuming include normal production and troop movements.

- **54 posts**. The editor changed boards, cancelled a direct request, kept a dispatched shipment, adjusted a fortress roster and added coins. Two guardhouses started with three residents each and one new coin per guardhouse. At (52, 29) three privates became two privates and a private first class. At (55, 109) the five rank counts changed from `1,1,0,0,1` to `0,1,1,0,1`. Both coins were spent. The owner totals changed with the promotions.
- **52 posts**. One general in the fortress at (18, 90) was joined by a soldier of each lower rank. All five appeared in the paused save. After play resumed only the general stayed, consistent with the player's interior staffing setting. A second fortress accepted a separate stock and delivery change.
- **Full garrisons**. Two further copies filled all 100 eligible buildings with generals up to their unreserved capacity and raised the coin stock to the available limit. The paused game saved the expected 143 and 199 residents across all posts, with 109 and 141 coins. Both copies also completed a run, save and reload. These are sample checks, not a guarantee about every mission, transport route or later battle.

## Reproduce the military checks

Use Node.js 24 and run the commands below from the repository root. Browser tests use synthetic positions. Private saves and game assets must stay outside the repository.

```sh
npm ci
npm run browsers
npm test -- 'goldMilitary|goldHeadquarters|goldReserve|reserve.test|watchtowerLimits|rttrMilitary'
npm run test:rosters
npm run build
npx playwright test -g "@military" --workers=1
npm run check
```

The [Gold fixture](../tests/fixtures/goldMilitary.ts) has four types, nonmatching structure and inventory numbers, a captured fortress and an outstanding order. The [RttR suite](../tests/unit/rttrMilitary.test.ts) checks snapshot versions, compression, reserved places, rank restrictions, ownership totals and event references. See [RttR military records](rttr-military.md) for the engine-specific checks.

## Manual military acceptance

1. **Both views.** Start in Storage. Edit one warehouse, switch views, filter by player and type and select a post on the map. Compare the list, map and details. Combine state filters and clear them. Change language and check that the original draft and selection survive. Repeat at a narrow width.
2. **Gold.** Compare all four building types against the running game, including an empty post and a captured building if available. Record soldiers by rank, owner, location, stock, orders and actual delivery setting. Change a rank, adjust the size of an eligible post, add a coin and switch off deliveries. Check that direct waiting orders are withdrawn and that dispatched shipments remain. Include a storage change. Load the exported TRANS with its original companion files and verify both maps before resuming.
3. **RttR.** Use the same game build before and after the edit. Record owner, coordinates, rank counts, orders, stock and player totals before advancing the simulation. Check that an incoming shipment reduces coin space and locks the delivery setting. Include a post with active soldiers that must remain protected.
4. **RttR export.** On an eligible post, change coin stock and delivery policy. Try adding, removing and changing the rank of a resident. Keep at least one resident. Undo across both views and check the owner totals again. Export a combined storage and military edit. Reopen the result in the editor and game, advance the simulation, save and reload. Record subsequent reassignments and promotions separately from the initial load.
5. **Multiple headquarters.** Where supported, create another headquarters in the game and save. Give each headquarters a different board count. Confirm all coordinates in the review, reopen the download and compare another player's stock.
6. **Available soldiers.** Set a positive count at a Gold headquarters with an unfilled reserve and check its separate defender change. Compare the in-game book before and after resuming. Try zero, an unchanged rank and a second headquarters.
7. **Watchtowers.** Compare a tower with no claims to one with two reserved places and one dispatched coin. Check both the displayed capacities and the selectable limits. Switching off deliveries must leave room for the travelling coin.
8. Keep the original, the edited copy and the game-resaved copy separate. Record the engine revision and any unexpected changes before drawing conclusions about compatibility.

---

# Archived verification for version 2.0.3

The baseline is [the published 2.0.2 commit](https://github.com/hylmarj/settlers2-savegame-editor/commit/e22ab7a9ffb6423f82fd47b91ba80405d7443b77). These checks ran on Linux with Node.js 24.24.0 and Playwright 1.66.1. The repository still requires the full CI run and the Windows WebKit job before merging.

| Check | Result |
| --- | --- |
| Jest | 1,512 tests passed in 50 suites |
| Measured application coverage | All 2,295 statements, 987 branches, 454 functions and 2,039 lines covered |
| CRAP | 451 functions checked, maximum 15, limit 30 |
| Playwright | 640 cases registered. The focused run passed 10 reservation cases in five profiles and 19 publication and help cases in Chromium. The full suite was left to CI. |
| WebKit under load | Both reservation cases passed three times each with two workers, zero retries and the original 60 second timeout. Durations ranged from 15.9 to 47.2 seconds on this machine. |
| Tooling | TypeScript, build, ESLint, Prettier, API documentation, 20 documentation tests and 8 risk checks passed. |
| Pages | 49 policy tests passed. The release guard and the website generator rejected the previous release HTML and a one-byte change. The visible download links follow the latest release. Structured metadata still names the exact build. |

## Save compatibility

- Two private DOS saves contained 2 and 14 buildings. All 24 exports matched both 2.0.2 and independent byte offsets across 6,912 assignments.
- On a real RttR snapshot 15, all 310 editable values across five buildings were changed. The 744 affected counters and all other decompressed bytes matched a separate calculation. Restoring the original stock reproduced the original file.
- Six native checks covered snapshots 9, 14 and 15, including harbors. Outputs matched 2.0.2. The engine reloaded the saves after 1,000 simulation frames.
- In the offline editor, Chromium, Firefox and WebKit each checked 62 RttR fields in eight languages, the ownership note and the latest release link. The same edits produced identical downloads, which were reopened before loading the two DOS files.

The standalone file `Settlers-II-Editor-v2.0.3.html` has SHA-256 `f7a08e6ef8df0a859a14d64347b688a02d6df8dcefce3583a6f8079681706141`.

## Reproduce the public checks

After `npm ci`, `npm run browsers` and `npm run build`, run these checks from the repository root. Start the two-worker test separately from other browser suites.

```sh
npm test -- --runTestsByPath tests/unit/guide.test.ts tests/unit/publication.test.ts tests/unit/ui/opening.test.ts
npx playwright test tests/e2e/rttr.spec.ts -g "@patch203" --workers=1
npx playwright test tests/e2e/rttr.spec.ts -g "@patch203" --project=webkit --workers=2 --repeat-each=3
npx playwright test tests/e2e/publication.spec.ts tests/e2e/interface.spec.ts --project=chromium --workers=1 -g "Static publication|localized address|current release|Czech help"
npm run check
```

The public browser tests use generated saves. Private save files and game data are excluded from the repository.

# Archived verification for version 2.0.2

The baseline is [the published 2.0.1 commit](https://github.com/hylmarj/settlers2-savegame-editor/commit/be52651382ae2f526c6b9791e97b585e3b56083f). These local results use Linux, Node.js 24.24.0 and Playwright 1.66.1. GitHub Actions and a physical Windows machine are separate checks.

| Check | Result |
| --- | --- |
| Jest | 1,504 tests passed in 50 suites |
| Measured application coverage | All 2,295 statements, 987 branches, 454 functions and 2,039 lines covered |
| CRAP | 451 functions checked, maximum 15, limit 30 |
| Inventory names | 73 physical rows and eight locales, 584 comparisons. The [warehouse notes](rttr-format.md#warehouse-labels) explain the sources and editorial translations. |
| Playwright | 25 focused RttR cases passed across five profiles with one worker, tracing enabled and no retries. Chromium passed 14 other publication and layout cases. An eight-language dialog loop hit its shared 30-second limit under load. All eight independent cases passed after splitting the loop, with the original limit per case. The full suite contains 635 cases. |
| Tooling | TypeScript, build, ESLint, Prettier, API generation, 20 documentation checks and 8 risk checks passed. |
| Pages | 48 policy tests passed. The local generator and the deployment guard both rejected the actual 2.0.1 HTML and a single altered byte in 2.0.2. The tag guard also resolved v2.0.1 to [the successful main push](https://github.com/hylmarj/settlers2-savegame-editor/actions/runs/51429739065). |

## Save compatibility

- Two private DOS saves contained 2 and 14 buildings. All 24 exports matched both 2.0.1 and the independent byte offsets across 6,912 assignments.
- In a real RttR snapshot 15 without add-ons, each of the 310 editable counts in five buildings was changed. A separate check rebuilt the expected uncompressed bytes from known warehouse and player offsets. All 744 changed counters and every other byte matched. Restoring all quantities reproduced the exact original compressed file.
- The six native checks described under 2.0.0 covered snapshots 9, 14 and 15, including harbors. Each export matched 2.0.1 byte for byte. The engine reloaded the saves after 1,000 simulation frames.
- In Chromium, Firefox and WebKit the offline editor opened the human headquarters with 49 privates. All 62 available field labels matched the reference in each language. The same edits produced identical downloads, which were reopened before switching to two Gold saves. These private samples and the native client stay outside the source archive.

The standalone file `Settlers-II-Editor-v2.0.2.html` has SHA-256 `078687d038dc2952831764d628954455f7c1ea986bf8a081b52fb17e82d94e13`.

## Reproduce the public checks

```sh
npm ci
npm run browsers
npm run build
npm run test:pages
npm run risk
npx playwright test tests/e2e/rttr.spec.ts -g "@patch202" --workers=1
npm run check
```

Keep the full check enabled for the pull request. The focused run is for diagnosis. Publish the release only after the push check for the merged commit passes. See the [release procedure](../README.md#publish-a-release-and-update-github-pages).

# Archived verification for version 2.0.1

These are local results on Linux with Node.js 24.24.0 and Playwright 1.66.1. The source change is based on the [released 2.0.0 commit](https://github.com/hylmarj/settlers2-savegame-editor/commit/c9febb5908afb733a4823f01506e7afc1e107b35). Keep the results for each version separate.

| Check | Result |
| --- | --- |
| Jest | 1,484 tests passed in 49 suites |
| Measured application coverage | 2,292 statements, 975 branches, 455 functions and 2,035 lines covered out of the same totals |
| CRAP | 452 functions checked, maximum 15, limit 30 |
| Gold Edition | 24 exports from two private inputs with 2 and 14 buildings. All 6,912 field assignments across the exports matched the independent DOS offsets and the previous release byte for byte. The original files remained unchanged. |
| Return to the Roots | Repeated the six native engine checks described under 2.0.0, using snapshots 9, 14 and 15. All six exports were byte-identical to their 2.0.0 counterparts. Each was loaded by the native reader, saved, reloaded, simulated for 1,000 frames and reloaded again. The comparison covered player totals and the difference between visible and available stock. |
| New Playwright cases | All 15 passed in one run with one worker, tracing enabled and zero retries. The three cases ran in Chromium, Firefox, WebKit and the Android and iOS profiles. This is a focused run of the 590 registered tests. |
| Tooling | TypeScript, build, ESLint, Prettier, API generation, 20 documentation checks and 8 risk checks passed. |
| Pages policy | 33 local checks. The release guard also resolved the annotated tag `v2.0.0` and selected [the successful main push](https://github.com/hylmarj/settlers2-savegame-editor/actions/runs/51403792587) via a read-only GitHub request. |

The native data and game binaries are private test inputs. Neither the release archive nor the GitHub Actions workflow requires a local game installation. The complete editor file `Settlers-II-Editor-v2.0.1.html` built in this environment has SHA-256 `0f240178f9227665f1f043f4607e001d6b93eee0cdc8c793b5f558f2070ba68a`.

## Reproduce the patch checks

Use Node.js 24. Run `npm ci`, `npm run browsers` and `npm run build` from the source directory, then run these commands.

```sh
npm run test:pages
npm run risk
npx playwright test tests/e2e/rttr.spec.ts -g "@patch201" --workers=1
npm run check
```

- Put a computer first and a human second. Editing the human alone must show no warning. Editing the computer must identify the first slot and name. Undo must clear that warning while retaining the human edit.
- Give two people warehouses. Changes to two buildings of the same owner must produce a single name. Change language and undo the other owner's edit. Only the first name should remain.
- Reserve a log and two boards. Replacements of 0 and 1 must identify boards and the minimum of 2. Neither rejection may create an undo step. Apply 2 and undo once to recover the original quantities.
- The [component test](../tests/unit/ui/stockMessages.test.ts) checks rank names and exact binary positions while switching between editions and all eight languages. The [lobby tests](../tests/unit/ui/ownerNotice.test.ts) cover empty slots, missing names and a human without a store.

During the initial browser run, the default 30-second budget expired in three WebKit tests and one iOS profile test. The review cases now use uncompressed inputs, avoid unnecessary navigation and reuse the same form after a rejection. Only these three multi-step tests have a 60-second budget in this group. Locator assertions keep their five-second timeout. The existing offline tests still cover compressed input and output.

The full browser matrix remains part of `npm run check`. Run the entire workflow on the pull request and wait for a separate successful push check on the merged commit. The publishing guard verifies the source commit. Verify the SHA-256 of the uploaded HTML separately against the standalone build.

# Archived verification for version 2.0.0

## What the public tests cover

The public test suite uses constructed game records. The independent wire-order tests cover 18 combinations of snapshot version, compression and enabled add-ons, six nonempty harbor queues and five armored ranks. Switching from Gold to RttR and back checks both food products against their expected byte positions in each game. The localized minimum and profession checks cover every language. Run `npm ci`, `npm run browsers` and `npm run check` with Node.js 24. For only the new import and export cases, run `npm run build` and `npx playwright test tests/e2e/rttr.spec.ts --workers=1`. Playwright opens the downloaded HTML, changes the player, edits a harbor, changes language, verifies the downloaded bytes, opens the result again and switches back to a DOS save. It also checks mixed folder candidates and unknown versions.

A known-good export is computed from hand-specified row positions and signed stock changes, independently of the parser's key table. The suite compares the whole file, not just decoded fields. Tests cover two exports from the original, reordered transactions, changes with zero net effect, overflow, armor and shipment floors, disabled production chains, clipped roads, a shipyard, a temple, malformed references, changed check words, corrupt compression and extra trailing bytes. The browser suite uses the same public controls as the Gold editor. The DOS test suite still uses its own byte layout.

Local run on Linux, Node.js 24.24.0 and Playwright 1.66.1.

| Check | Result |
| --- | --- |
| Jest | 1,466 tests in 48 suites passed |
| Instrumented application code | 2,255 statements, 949 branches, 446 functions and 2,008 lines covered out of the same totals |
| CRAP | 443 measured functions, highest score 15 for grid traversal, threshold 30 |

Coverage measures the TypeScript application under `src`. It cannot establish compatibility with every game build. The native engine checks below used separate private data and do not run in CI.

## Native SAV checks

A headless harness used the C++ reader, game state, simulation and writer from stable 0.9.5 (`397f2b23`) for snapshot 9 and from revision `ae98f3f4` for snapshots 14 and 15. It loaded each source and each editor export and checked every stored pair of visual and real counts and every player total. The harness then saved and reloaded the export, ran 1,000 game frames without AI commands, saved again and compared the reloaded state to the simulated state. No original save, private map, game code or player name is included in this repository.

| Snapshot | Case | Independent check |
| --- | --- | --- |
| 15 | 128 by 128 private match, two HQ and three warehouses | Edited a different field in each building. The 921,071-byte snapshot differed only at 15 expected 32-bit counters. A stack of 27 logs with 26 free became 127 with 126 free. The owner total went from 58 to 158. |
| 15 | Two generated maps with two HQ, two warehouses and three harbors each | Edited all three ports and one warehouse per map. One map had an active expedition and empty lobby slots between players. The expedition and slot indices were preserved. |
| 9 | Stable 0.9.5, two generated matches with and without gaps in the lobby | Set boards to 91 at one harbor, builders to 15 at a second harbor and 12 in a store, and generals to 8 at the opponent's harbor. The 251,943-byte and 243,727-byte uncompressed snapshots both matched the independently expected changes. |
| 14 | Eight headquarters in an engine regression map | Changed builders to 100 through 107 by player. The native reader confirmed every value and total. |

The PR correction produced the same six exports byte for byte as the earlier release candidate. All six passed the native load, save, simulation and reload checks again. The packed and equivalent raw snapshots in all six cases produced the same inventories. The native checks do not include rendering the game, testing online play or validating AI behavior. A newer Nightly may introduce a different binary layout. The editor rejects unsupported snapshots before exposing any fields.

The newer engine also loaded the two edited version 9 saves, wrote version 15 files and reloaded the simulated state. The editor itself always writes the input version.

## Browser checks and scope

The failed Linux run of [PR 6](https://github.com/hylmarj/settlers2-savegame-editor/actions/runs/51369617669/job/158710808415) had ten instances of one layout error. At 941 CSS pixels the French headquarters option needed 248 pixels in WebKit. Only 206 were available. A narrow system font could conceal that defect locally.

On the revised editor, the two affected widths passed in all five Playwright profiles in one Linux run. The focused run used one worker with the default 30-second test timeout, tracing on failure, zero retries and the original one-pixel tolerance. The four selected labels are now measured together after each language switch. Each requested menu must be present exactly once.

```sh
npm run build
npx playwright test tests/e2e/interface.spec.ts --workers=1 -g "keeps both screens usable at (320|941) CSS pixels"
npx playwright test tests/e2e/interface.spec.ts tests/e2e/rttr.spec.ts --workers=1 -g "wide glyphs|reaches civilian"
```

The additional scenarios exercise wider text at 320, 701 and 941 pixels, a link to civilian workers on a narrow phone, worker previews in French and Czech, product names and the minimum accepted quantity. Device profiles emulate browser settings. Physical phones and their native file pickers still need manual testing.

All six RttR scenarios passed in Chromium. A clean build with the additional 701-pixel adjustment passed all 20 targeted cases together on the five profiles with one worker, tracing disabled for this run, no retries and the standard timeout. This included the original ten cases and the new font and worker checks. During development some browser runs on this shared host exceeded 30 seconds. The repository retains the original timeout and trace settings.

A separate comparison used DejaVu Sans on the original PR and the corrected build. The WebKit measurements below are rounded to the nearest CSS pixel. With more space the 941-pixel toolbar can use the normal font size. Native controls include the arrow and padding in their required width.

| Viewport | Original menu | Original label | Revised menu | Revised label |
| --- | ---: | ---: | ---: | ---: |
| 320 | 223 | 234 | 289 | 234 |
| 941 | 206 | 248 | 447 | 275 |

The revised build passed the independent overflow and menu checks in all eight languages at 320, 701, 941 and 1121 CSS pixels in Chromium, Firefox and WebKit. At 701 pixels the French bulk menu required 244 pixels in WebKit and had 256 available.

The downloaded HTML opened the private 128 by 128 match at a 375-pixel viewport, checked both Czech food names and the initial quantities 6 and 0, edited all five buildings and switched from Czech to French. Chromium, Firefox and WebKit each suggested a separate `-edited.sav` name, downloaded exactly the bytes checked with the native engine, reopened the result and opened the two Gold inventories with 2 and 14 buildings. No HTTP or HTTPS requests were observed.

An earlier Gold regression pass on this release line edited and reopened 72 fields in one DOS save and 504 in another. All three desktop engines checked each label against the eight-language test contract and compared the downloaded bytes with independently patched copies. Those results are separate from the focused checks of the PR correction.

These focused checks do not certify the full suite of 575 Playwright cases on the final commit. Run `npm run check` before merging and require both GitHub Actions jobs to pass. The standalone HTML for this revision has SHA-256 digest `6cb50128cfbdc44f41ecd9be9ade8e3a6136b9cc8bca38e559dc831def4665e3`.

## Localized guides

The eight Markdown guides and their eight Pages counterparts each use a localized welcome screen, Gold inventory and RttR harbor. The browser test checks resolved URLs, localized alternatives, intrinsic width and the SHA-256 of every served image against the capture manifest. Jest checks the Markdown links and local image bytes. The capture script verifies the active language, translated controls and the harbor's board counts.

All 11 Chromium publication tests passed, including the eight guides with JavaScript disabled. Both substitutions described below failed as expected on an isolated copy. The URL assertion caught the German link. The image digest caught the changed bytes under the correct French filename.

To test the checks themselves, use a disposable copy of the build. Change `images/editor-cs.jpg` to `images/editor-de.jpg` in `dist/site/cs/guide/index.html`. Separately, copy the bytes of `dist/site/images/rttr-de.jpg` over `dist/site/images/rttr-fr.jpg` without changing its name. Run the following before and after restoring the build.

```sh
npx playwright test tests/e2e/publication.spec.ts --project=chromium -g "guide in (cs|fr)"
```

The first run should fail on the Czech link and the French file digest. Rebuild with `npm run build` to restore both. Only refresh the capture manifest when intentionally updating the guides, using `node scripts/screenshots.mjs` followed by `node scripts/site.mjs`. Review the new images before committing.

---

## Archived verification for version 1.2.0

## Switching languages

At 1348 by 926 CSS pixels, open the example in English, select map marker 5 and choose Ukrainian. In the released 1.1.6 HTML, the fifth row grew from about 81 to 105 pixels. Its lower edge ended 96 pixels below the list in Chromium, Firefox and WebKit. With 1.2.0 the edge remained within the list in all three engines. The regression test also checks the selected row while changing to Russian, German, Polish, Spanish, Czech and English. It measures the words in the Undo caption separately so two whole words on separate lines are valid.

The native picker exposed two additional layout issues. At 941 pixels, a long German or Spanish headquarters label could truncate the coordinates. The layout tests measure the active player and building options alongside the bulk controls. In Firefox, following the Changes shortcut from the bottom of the page could put part of the army warning under the toolbar. Fragment navigation now targets a stationary container. The tests still sample the top, center and bottom of the warning.

The WebKit keyboard scenario now focuses the language picker before changing the option. A programmatic selection alone could leave focus on Apply, so Shift+Tab did not exercise the intended path. The test checks both focus and visibility on the amount input before repairing the invalid inventory.

## Static pages and history

Each of the seven editor addresses and its guide has an independent HTML response. Tests turn JavaScript off, follow the guide link and return to the editor. They verify the localized heading, canonical address, reciprocal language links, structured data, screenshots and sitemap membership. The save editor itself requires JavaScript. After localizing the example images, the publication checks ran again against the final guides in all five profiles.

A separate local browser check served the Pages files at the production URL prefix using intercepted requests. In each desktop engine it exercised all 49 ordered language pairs and checked the selected building, address, guide link and application URL. No requests left the local fixture. A history regression check went to Goods, changed language, used Back, changed language again and used Forward. The address kept the project prefix and the draft retained 246 boards.

## Local checks for 1.2.0

Linux, Node.js 24.19.0 and Playwright 1.66.1. The checks used synthetic data in the public suite. The optional private save checks ran separately.

| Check | Result |
| --- | --- |
| Jest | 1,039 tests passed in 39 suites |
| Application coverage | 100% of the instrumented statements, lines, functions and 606 branches under src |
| Complexity and coverage | Maximum CRAP score 10 across 332 measured functions, threshold 30 |
| Tool checks | 8 risk checks and 20 documentation checks passed. TypeDoc generated the API reference from 105 modules |
| Playwright | 525 passed across Chromium, Firefox, WebKit and the Pixel 7 and iPhone 13 profiles, four workers and zero retries |
| Separate offline WebKit run | 30 repeated file selection checks passed with one worker |
| Local saves | Each desktop engine checked 576 fields across 16 inventories, verified all seven sets of labels, compared every exported byte and reopened both copies |
| Deployment | actionlint passed. 21 local workflow simulations with a stub GitHub CLI covered the release checks, rollback and site generation with and without a verification token |

The original save files were unchanged and are excluded from the repository. A clean build from the source archive reproduced the offline HTML and the contents of the Pages directory. These were local checks. Production deployment, Windows, physical devices, assistive technology and the DOS game need separate verification. See [manual acceptance](#manual-acceptance-still-required).

The standalone HTML for 1.2.0 has SHA-256 digest `66cda7be4025e22437be89eeeb1f2d94ae78b03c83bc168d26a401687c3b576c`.

## Earlier results for 1.1.6

## Russian and Ukrainian

The language tests switch a loaded save between languages with pending edits to a warehouse and a rival harbor. The offline checks exercise both directions between Russian and Ukrainian. They undo an invalid value, compare the edited file with an independent byte sequence and change language again before confirming the download. The browser suite also checks the four sets of 36 accessible field names, help text, version history, import errors and the selected operation at narrow widths.

The first layout could clip the Russian and Ukrainian error labels next to the stock icons. A new scenario clears the log, board, stone and general counts in the same inventory and checks for overflow at six widths from 320 to 1,440 CSS pixels. It failed before the layout fix. Using two columns for these languages in narrow rows made it pass in all five profiles.

## Local checks for 1.1.6

The checks ran on Linux with Node.js 24.19.0 and Playwright 1.66.1. The five browser profiles cover Chromium, Firefox, WebKit and the Pixel 7 and iPhone 13 emulations.

| Check | Result |
| --- | --- |
| Jest | 1,008 tests passed in 38 suites |
| Coverage and risk | All 581 branches covered. Maximum CRAP score 10 across 320 functions |
| Playwright | 455 passed on five profiles with four workers and zero retries |
| Separate WebKit selection run | All 30 repeated offline checks passed with one worker |
| Local saves | Each of three browser engines verified 576 fields across 16 inventories, switched among four languages, checked every exported byte and reopened both copies |

The two source saves were unchanged and are excluded from the repository. Browser emulation does not cover physical devices, Windows or the DOS game. See [manual acceptance](#manual-acceptance-still-required).

The standalone HTML for 1.1.6 has SHA-256 digest `4f4cb36a4477bda60461f085667dfc4f063926771b4e1c0f6bdaed3411209644`.

## Earlier results for 1.1.5

## File drops at startup

The opening screen could appear before its document listeners were active. The browser delivers a drop only once. Registering the listeners in a layout effect closes that gap. The picker, inventory format and export logic are unchanged.

- `tests/unit/ui/startup.test.ts` renders the app directly, sends a file event synchronously and checks that unmounting removes the listener. Both the dragover and drop cases failed with the old hook and passed with the fix.
- `tests/e2e/opening.spec.ts` drops two saves with different soldier counts and a mail file. It checks both choices, excludes the mail file and opens the expected inventory. The shared drop helper also verifies event delivery in the translation test.
- A separate Linux WebKit comparison using the iPhone 13 profile delivered one drop at DOMContentLoaded in each fresh context. Version 1.1.4 handled 0 of 10 early drops and version 1.1.5 handled 10 of 10. After normal Playwright navigation, both builds handled all 10. The experiment deliberately varied the timing. It does not estimate how often users encountered the problem.

## Local checks for 1.1.5

The Linux checks used Node.js 24.19.0 and Playwright 1.66.1. The iPhone 13 profile uses WebKit emulation. Native Windows and physical devices require separate verification.

| Check | Result |
| --- | --- |
| Jest | 998 tests passed in 38 suites, including the two new startup cases |
| Coverage and risk | All 581 branches covered. Maximum CRAP score 10 across 320 functions |
| Focused WebKit runs | 30 offline selection checks and 66 HTTP checks of opening and interface behavior passed with one worker |
| File order | All six permutations of two saves and a companion file offered only the two saves and opened the selected inventory |
| Offline round trip | Chromium, Firefox and WebKit each verified 576 fields across 16 inventories, compared all exported bytes and reopened both copies |

The two source saves were unchanged and are excluded from the repository. The focused checks overlap with the full browser suite.

The local standalone HTML for 1.1.5 has SHA-256 digest `68e2a83afc56545b4860cae530be1748617fa2bec5daa6e822cf8b3779b15e4e`.

## Earlier fixes in 1.1.4

The 1.1.3 run below covered one Linux font configuration. It did not predict the results on other systems. Four scenarios accounted for the reported Windows and hosted failures.

| Scenario | What changed | Regression coverage |
| --- | --- | --- |
| Long group label | Reserve space for the native selector in the two-column layout. | Measure the chosen option in English and Czech at 941 CSS pixels and the surrounding widths. |
| Army warning | Put the retry label and advisory on separate lines. Keep the receipt on a full-height grid row. | Scroll the review and the document, check the hit targets and ensure the button ends before the receipt starts. |
| Keyboard skip | Use a button for the focus command. | Use Tab and Enter across a 200-building map. Verify focus, selected building, URL and undo history. |
| Duplicate copies | Keep the size and modification time for the lifetime of the selection. | Simulate changed metadata, switch languages with real disk fixtures, keep both colliding files hidden and open the distinct slot. |

A local Linux run using DejaVu Sans for the system font reproduced both layout failures on each of Chromium, WebKit and the Android and iOS profiles before the fix. The old selector measured 200 CSS pixels. Its English option needed 203 or 209. The warning failure happened after resizing to 1152 by 744 and requesting a download. The label of the original scenario described its starting width of 1280.

The Windows report showed a missing warning after switching languages and a skipped link. The exact native file behaviour could not be established from the screenshots. Run the tests on Windows and check the hosted job before merging.

A further run on Playwright 1.56.1 exposed an intermittent directory upload timeout on the iPhone profile. The trace showed the correct inventory already open while the test was waiting for the file chooser. In that version, the directory upload could race the registration of the input event listener. Playwright 1.66.1 awaits registration before sending the directory. The test still requires both delivery and the correct slot, with the original time limit.

## Reproducing the checks

Use Node.js 24 and the lockfile. Run `npm ci`, `npm run browsers` and `npm run check`. On Linux CI the workflow installs browser system libraries as well. The standard suite uses two workers on Linux and one on Windows, with zero retries. Both Playwright configurations continue after test failures. See the [complete browser report](../README.md#read-a-complete-browser-test-report) for all failed or unexecuted cases. The warning cases have a separate 60-second allowance for a complete sequence of edits to nine buildings. Individual visibility checks retain the five-second timeout. The CI job limit is 35 minutes including dependency installation.

Version 1.2.0 runs 105 scenarios per profile. Version 1.1.6 had 91, including two offline language scenarios and one directory layout scenario added after version 1.1.5. The original 1.1.4 run below predates the two checks for timestamps in the same displayed second and across a second boundary. Both checks use explicit browser File timestamps, alongside the selection from disk. The unit suite includes separate regressions for file size and timestamp changes. See the [README](../README.md) for the focused command and trace viewer.

The original 1.1.4 standalone HTML has SHA-256 digest `a80262bdbd5f3b0830d2c43b678819a2c603f20fb14909fdd326f65c894382d5`. Compare a clean rebuild against the file attached to the release.

An in-game check of 1.1.3 confirmed that edited headquarters and other warehouses could be loaded. A save to another slot and a subsequent reload were not reported. The [manual checklist](#manual-acceptance-still-required) covers those steps.

## Original local results for 1.1.4

The clean Linux installation used Node.js 24.24.0, npm 11.21.3, Jest 30.5.2 and Playwright 1.66.1. The full command was `CI=1 npm run check`. The browser versions were Chromium 161.0.8219.4, Firefox 162.0.1 and WebKit 27.2. The Pixel 7 and iPhone 13 profiles use browser emulation.

| Check | Result |
| --- | --- |
| Jest | 996 passed across 38 suites |
| Coverage of application code | 1,370 statements, 581 branches, 320 functions and 1,226 lines, all covered |
| CRAP | Maximum 10 across 320 functions, threshold 30 |
| Node test runner | 8 checks of the risk calculation and 20 of the documentation rules passed |
| TypeDoc | Generated reference for 97 source modules |
| Playwright | 430 passed across five profiles with zero retries |

Separate comparisons are excluded from the totals. The eight failing layout cases from 1.1.3 passed against the new HTML with their original assertions and time limits. With the new Chromium and the same tests, substituting the original 1.1.3 HTML reproduced both failures. Ten iterations of three file selection scenarios on desktop WebKit and the iPhone profile also passed, including a separate visibility check for the translated warning.

The offline comparison checked two private saves with 2 and 14 active inventories. In each browser it read, edited, exported and reopened 576 fields and compared the full downloaded bytes. The two originals were unchanged. The saves and browser traces are excluded from the repository.

## Historical results for 1.1.3

A fresh installation on Linux used Node 24.24.0, npm 11.21.3, Jest 30.5.2 and Playwright 1.56.1. After extraction into a path containing a space, `npm run setup` installed 447 locked packages and started Vite on loopback. The example had 36 editable fields. The final local `CI=1 npm run check` used two browser workers and zero retries.

| Check | Result |
| --- | --- |
| Jest | 994 cases in 38 suites, including component integration tests |
| Application statements | 1,366 of 1,366 |
| Branches | 579 of 579 |
| Functions | 317 of 317 |
| Lines | 1,224 of 1,224 |
| CRAP | 317 functions, maximum 10 in `prepareBatch` and `ExportPanel`, threshold 30 |
| Node test runner | 8 risk checks and 20 documentation checks |
| Playwright | 84 scenarios on five profiles, 420 runs |
| TypeDoc | 97 application modules, including private members |
| Offline HTML | 136,289 bytes |

A rebuild produced two identical HTML files in `dist`. Both files and the separate download share the following SHA-256 digest.

```text
85803dc38b2d9b82af9566ad417ca699903f7231e8ad49ab17c9b56560721f1d
```

Jest measures TypeScript and TSX in `src`. CSS, tests, build scripts and generated files are outside this metric. Browser checks run separately. Coverage thresholds remain at 95% for branches and 98% for the other three measures. The [audit follow-up](audit-response.md) links each change to its regression tests.

## Audit checks

The comparison started with the 414 files in the original 1.1.2 archive. Its SHA-256 digest, the standalone page and the verification report matched the three identifiers in the audit. The previous release was tested separately from the candidate. All seven new Jest cases and all ten retry runs failed on the original as expected. The separate audit suite then passed all seven Jest cases and 20 browser runs against 1.1.3. These overlap the integrated suite. Do not add them to the project totals.

The project includes the original 78 browser scenarios, four from this audit and two more for keyboard navigation. Each runs in Chromium 141, Firefox 142, WebKit 26 and the Pixel 7 and iPhone 13 profiles. The suite covers both the production preview and the standalone HTML opened from disk. Mobile profiles are simulations on Linux.

Several browser suites ran concurrently during development. A Jest process was killed, a WebKit target crashed, a Firefox page closed and a separate Pixel 7 check timed out. These interrupted attempts are excluded from the final counts. The complete project run in the table used the original CI settings. No tests were skipped and the project timeouts were unchanged.

### D1. A failure after a confirmed download

The test verifies the first download and confirms receipt. It makes the next Blob URL allocation fail exactly once before dispatch. The latest error replaces the confirmation on screen without revoking the receipt for the earlier file. The next download matches the expected bytes and clears the error. A new edit requires confirmation again. This test cannot observe every cancellation after the browser takes over.

### D2. A warning below the last visible player

Seven players each received one general. Player eight received 600 in each of two warehouses. The net increase was +1,200. At 1,280 by 768 and 360 by 640 on the original page, zero pixels of that player's warning intersected the list viewport in all three desktop engines. The new heading warning is outside that viewport. The project tests check that it stays readable in English and Czech at both ends of the list, describes the download button and disappears on undo. At the bottom of the page, the heading itself could disappear behind the toolbar at 360 by 640. After a download, Firefox could also scroll the heading behind the toolbar on wider screens. The download button now repeats the advisory at all widths. A browser check verifies the entire button and the advisory in both languages after the page scrolls to the bottom. Its name stays the same and it exposes the warning as a single description. Valid exports remain enabled.

A wrapped receipt could clip the top seven pixels of the warning on a 1,152 by 744 laptop when the panel was scrolled to its lower limit. The new assertion failed in Chromium before the spacing adjustment. It checks the warning and the confirmation button together, without clicking either one to reveal it. A further pass scrolled both the page and the panel to their lower limits after the download. It checked the warning inside the retry button, the button itself and the confirmation control at three points each. All 96 combinations passed across 16 laptop sizes, two languages and three desktop engines.

### D3. Source identity and cached totals

A storage slot numbered 0 had 40 privates in one save and 22 in another. Calling the internal summary function with a building from the second save and a session from the first yielded +18 in 1.1.2. The result persisted after supplying the correct building. The normal UI does not combine unrelated inputs this way.

The independent check paired all four real saves in both directions. For each matching storage ID it started with an empty cache and then repeated the experiment in a fresh session with a primed cache. Of 68 calls with foreign buildings, 30 left an incorrect value in the old cache. The new version rejected all 68 through both summary functions. A subsequent call using the correct building always returned zero and the session stayed clean.

### Keyboard and accessibility checks

- The Firefox tests reproduced a clipped upper edge at 640 by 360 and a clipped lower edge inside the directory at 768 by 1,024. The new checks require the whole row without activating it. A separate WebKit case checks the amount field when moving back from Apply.
- Two keyboard walks started at an invalid field, continued eight steps forward and 26 back and sampled the top, center and bottom of the active control. The first covered only quantity fields. The second started at boards and continued through the bulk controls, shortcuts, selectors and building list. Both walks ran on the three desktop engines at 320 by 568, 360 by 640, 640 by 360, 768 by 1,024, 1,280 by 768 and 1,366 by 768. Each completed 630 checks. The walks overlap and are reported separately. Repeating the second walk in English also passed all 630 checks.
- Map pin names include the visible number. The accessible description of a valid input identifies the original quantity. Invalid fields announce the hint first. Browser checks caught a decorative multiplication sign that jsdom had excluded. The sign is now outside the element referenced by the input.
- The folder picker still requires both delivery and the correct slot, including late driver failures. A previous 1.1.2 stress run had a timeout also seen on a plain file picker. A stress run on the final 1.1.3 HTML using the supplied iPhone 13 profile passed 11 of 12 attempts while other suites ran. The first call to `fileChooser.setFiles` timed out after 12.5 seconds. The editor showed TRANS901.DAT and 321 boards and those assertions passed before the driver error was reported. This still counts as a failure. A separate run after the other suites finished passed 12 of 12 with the same timeout and no retries. The cause remains unresolved. Test the selection on an actual iPhone before claiming mobile support.

### Fault injection

Each experiment changed one behavior in an isolated copy. Counts refer to selected tests that correctly failed. These experiments do not estimate project-wide mutation coverage.

| Deliberate fault | Detection |
| --- | --- |
| Display an earlier receipt while the retry error is visible | 2 of 2 receipt tests |
| Warn at exactly 1,000 soldiers | 1 of 7 army review tests |
| Look at only the first player when deciding whether to show the indicator | 1 of 7 army review tests and both Chromium scenarios with eight players. The first six Jest cases missed it, so a seventh now exercises this case directly. |
| Require every displayed player to exceed the limit | 2 of 7 army review tests |
| Check only the storage ID | 5 of 7 summary ownership tests |
| Read starting stock from the mutable caller | 2 of 7 summary ownership tests |
| Stop validating identities after an incomplete rank | 1 of 7 summary ownership tests |
| Keep only the last building's delta | 13 of 15 army tests |

## Independent checks

The nine binary codec modules are unchanged from 1.1.2. The checks below use data and expectations outside the production writer.

- A separate reference model compared each of eight player totals in 2,914 states across 200 buildings. All 23,312 comparisons agreed, including incomplete ranks and net changes from -75 to +1,249,800. Those inputs exercise arithmetic only.
- A reference model agreed on 5,101 history states over 5,000 actions followed by exhaustion of the 100-step undo history.
- Eleven candidate values were applied independently to each of 900 fields in four known saves. All 9,900 results were as expected. There were 3,805 valid writes, 695 unchanged proposals and 5,400 invalid proposals. Only the valid writes produced a file.
- The [corpus tests](../tests/unit/core/Corpus.test.ts) exercise 256 layouts, 256 deliberately low building counts, 230 collision sets, 200 full inventories and refusal of 201 slots.
- Four existing DOS saves contained 2, 4, 5 and 14 inventories. Each desktop engine changed all 900 quantities. All 12 downloads matched the independent binary references, reopened correctly and left the inputs untouched. The comparison detected no HTTP or HTTPS requests.

Each additional check used a fresh copy of the same 204,619-byte input on all three desktop engines. Offsets are zero-based and specific to this file.

| Check | Result |
| --- | --- |
| Add 15,000 to each of three construction goods at headquarters | The sum changed from 216 to 45,216. The six changed bytes matched the independent expectation. |
| Add one board at warehouse (23, 23) | Only the value at 94,201 changed from 0 to 1. Reopening confirmed it. |
| Add one general at warehouse (23, 23) | Only the value at 94,313 changed from 0 to 1. Reopening confirmed it. |
| Add 600 generals at (23, 23) and 600 at (43, 29) | The player summary showed +1,200 and the advisory. Each warehouse remained below the local threshold. Only the words at 94,313 and 94,736 changed. Reopening confirmed both quantities and a clean review. |
| Raise headquarters logs from 47 to 64 and use native Undo in the warehouse | Both words at 93,494 and 94,199 remained 64. |

Personal saves are excluded from the archive. The included pictures use the fictional example. The results describe exported bytes and editor behavior only.

To repeat the 36-field comparison after a build, pass a directory of known good copies to the following command. The script expects complete, unambiguous records with stock that can be changed to its test values. It never writes to the input directory. Browser downloads are temporary. Keep the directory outside the project.

```sh
npm run test:saves -- "/path/to/copies"
```

## Input timing on a dense save

This comparison used headless Chromium 141 at 1,280 by 800 on the same synthetic save with 200 buildings. The order was 1.1.2, 1.1.3, 1.1.3, 1.1.2. Each cell reports the first and second pass for that version. Each pass measured 100 edits of the logs field after five warm-up edits. The dense case first set all 31 goods to 511 in each building. Both versions kept the review at 231 buttons for 6,200 changes.

| Version | Changed fields | Median | 95th percentile | Maximum |
| --- | --- | --- | --- | --- |
| 1.1.2 | 1 | 2.6 and 2.4 ms | 5.2 and 8.4 ms | 11.6 and 46.9 ms |
| 1.1.3 | 1 | 2.6 and 2.8 ms | 7.1 and 8.9 ms | 47.4 and 32.2 ms |
| 1.1.2 | 6,200 | 4.5 and 4.6 ms | 7.1 and 6.5 ms | 42.5 and 14.9 ms |
| 1.1.3 | 6,200 | 5.4 and 4.8 ms | 7.7 and 7.5 ms | 80.1 and 18.4 ms |

The timings cover a synthetic input event, an update of the page and a forced layout read. They exclude the wait for the next frame, keyboard hardware and painting. The comparison ran separately from the automated browser suites. Variation on the shared machine prevents drawing a conclusion about long-term speed or phone latency.

## Manual acceptance still required

The automated checks do not prove that the game accepts every edited population.

1. Quit DOS 1.51 and back up the entire SAVE folder for a skirmish with a headquarters, an additional warehouse and a visible opponent. Prepare two independent working copies. Keep the original backup intact.
2. In the first copy, add one board to just the second warehouse. Verify the download, replace the matching TRANS and load the same slot with F1. Check the warehouse, headquarters and opponent.
3. In the second copy, add one general at the same warehouse. Verify the download, replace the matching TRANS and load the same slot with F1. Inspect both buildings, the opponent, reserves and any deployments.
4. For each copy, save in a different slot, reload that slot in the game and reopen its TRANS in the editor. Match the inventories by owner and coordinates. Record the game build, source and destination slots, player, filename, building coordinates, quantities before and after each load and any unexplained differences. Stop the release if any difference is unexplained. Restore the backup after testing.
5. On a physical Android phone and iPhone, open the local HTML and pick a file. Read both selectors in each language. Check field visibility with the keyboard open, rotation at 400% map zoom, native Undo after switching buildings, download cancellation and the actual file in the file manager. Repeat keyboard Undo with Command+Z on a Mac.
6. With a screen reader, inspect a numbered marker, a valid quantity and an invalid one. Check the original quantity, the order of the validation hint and the single description on the download button in every language.
7. Rebuild and compare the final distribution again after any changes. Run the VS Code tasks on Windows and check a hosted GitHub Actions run. Physical devices, assistive technology, macOS, Windows, the game and hosted CI were outside the local test environment.

### DOS 1.51 acceptance record

Keep the filled record outside the public repository. Use a fresh copy of the same original SAVE folder for each run. Note the save slot and the exact coordinates instead of relying on the map number, which can change after the game resaves.

| Observation | Add one board | Add one general |
| --- | --- | --- |
| Game build, operating system and emulator | | |
| Source slot and target TRANS filename | | |
| New slot after saving in the game and matching TRANS filename | | |
| Player, building coordinates and rank if applicable | | |
| Baseline at warehouse, headquarters and opponent | | |
| After first load, including reserves or departures | | |
| After saving and reloading the new slot | | |
| Quantities in the new TRANS reopened in the editor | | |
| Unexpected differences and verdict | | |
