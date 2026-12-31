# The Settlers II savegame editor

**[Open the editor in your browser](https://hylmarj.github.io/settlers2-savegame-editor/)** · [Download the latest offline version](https://github.com/hylmarj/settlers2-savegame-editor/releases/latest)

Open a save from **The Settlers II Gold Edition (DOS 1.51)** or **Return to the Roots (RttR)**. Choose **Storage** to edit one building, **Find stock** to compare one item across a player's stores or **Military buildings** to manage garrisons and deliveries. All three views share one change list, undo history and download. Your save stays on your device.

| Game | Open | Storage | Military buildings | Download |
| --- | --- | --- | --- | --- |
| Gold Edition | `TRANS900.DAT` or the matching slot | 31 goods, 24 civilian professions, pack donkeys and five soldier ranks | Coins, deliveries and all five ranks at established posts, subject to reservations | Canonical DOS inventory file |
| Return to the Roots | `.sav` with snapshot version 9, 14 or 15 | The same goods and ranks, civilian professions and active production chains | Coins, deliveries, garrisons and spare armor with Leather Economy | One SAV with its original compression mode |

**Back up your entire SAVE folder before editing.** To try the editor without a save, select **Try an example**. Downloads are disabled in the example.

## Choose a language

Every guide shows the welcome screen, a Gold headquarters, **Find stock**, an RttR harbor and the military map in the selected language. Changing languages keeps your selected building, draft quantities and undo history.

| Open the editor | Illustrated guide on the web | Illustrated guide on GitHub |
| --- | --- | --- |
| [English](https://hylmarj.github.io/settlers2-savegame-editor/) | [Guide](https://hylmarj.github.io/settlers2-savegame-editor/guide/) | [Edit a saved game](docs/quickstart-en.md) |
| [Čeština](https://hylmarj.github.io/settlers2-savegame-editor/cs/) | [Obrázkový průvodce](https://hylmarj.github.io/settlers2-savegame-editor/cs/guide/) | [Jak upravit uloženou pozici](docs/quickstart-cs.md) |
| [Русский](https://hylmarj.github.io/settlers2-savegame-editor/ru/) | [Руководство](https://hylmarj.github.io/settlers2-savegame-editor/ru/guide/) | [Как изменить сохранение](docs/quickstart-ru.md) |
| [Українська](https://hylmarj.github.io/settlers2-savegame-editor/uk/) | [Посібник](https://hylmarj.github.io/settlers2-savegame-editor/uk/guide/) | [Як змінити збереження](docs/quickstart-uk.md) |
| [Deutsch](https://hylmarj.github.io/settlers2-savegame-editor/de/) | [Anleitung](https://hylmarj.github.io/settlers2-savegame-editor/de/guide/) | [Spielstand bearbeiten](docs/quickstart-de.md) |
| [Polski](https://hylmarj.github.io/settlers2-savegame-editor/pl/) | [Poradnik](https://hylmarj.github.io/settlers2-savegame-editor/pl/guide/) | [Jak edytować zapis gry](docs/quickstart-pl.md) |
| [Español](https://hylmarj.github.io/settlers2-savegame-editor/es/) | [Guía](https://hylmarj.github.io/settlers2-savegame-editor/es/guide/) | [Cómo editar una partida](docs/quickstart-es.md) |
| [Français](https://hylmarj.github.io/settlers2-savegame-editor/fr/) | [Guide illustré](https://hylmarj.github.io/settlers2-savegame-editor/fr/guide/) | [Modifier une sauvegarde](docs/quickstart-fr.md) |

On the website, changing languages updates the address without reloading the editor. Bookmark or share that address to open the editor in the same language. Back and Forward restore the language of earlier section links. The link carries no save data. You can read the guides without JavaScript.

![Welcome screen with the original village illustration and save picker](docs/images/welcome.png)

## Use the editor offline

In [the latest release](https://github.com/hylmarj/settlers2-savegame-editor/releases/latest), open **Assets** and download `Settlers-II-Editor-vX.Y.Z.html`, where `X.Y.Z` is the release number. Open the file directly in a modern browser. It starts in English and includes all eight languages, the inventory icons and built-in help. The illustrated guides are separate. You can disconnect from the internet before opening it.

GitHub also lists source archives. Their development page needs Vite. To build a standalone copy from source, run `npm ci` and `npm run build`, then open `dist/Settlers-II-Gold-editor.html`.

## Edit a saved game

When you open several saves, focus moves to the first available slot. Press Tab to move through the choices and Enter to open one. Nothing opens until you choose.

### Find one item across stores

1. Open **Find stock** and check the player. Choose an item from the list, use a shortcut or search for a name such as `boards`, `builders` or `donkeys`. You can search in any of the eight languages and omit accents. Press Enter in the search box to focus the first visible quantity.
2. Compare all stores or select a building type. **Hide unchanged zeros** keeps a row visible if you reduced its stock to zero. Your filter stays in effect even if a search returns no matches. **Total shown** covers only the visible rows. An invalid row hides that total. The save cannot be exported until you fix all errors, even in rows you have filtered out.
3. Type a quantity or use **+1**, **+10** or **+100** on one row. The same [storage limits](#storage-limits) apply here. A shortcut is disabled if the field is invalid or the addition would exceed its limit. Check reserved stock, protected soldiers and any extra Gold HQ defenders. Select the building name to jump to the same field in **Storage**.
4. Press Escape to restore the original quantity. If the row stays visible, type to replace the selected number. If the zero filter hides the row, the search box takes focus and selects the current query. **Restore visible quantities** restores just this item in the filtered results. Hidden stores, other items and other players keep their edits. One **Undo** reverses the whole restore.

To reproduce the screenshot, select **Try an example** and set the boards at headquarters to **240**. Open **Find stock**. The two warehouses hold 17 and 0, so the player has **257** boards in storage. Select **+10** beside the warehouse with 17 to bring its stock to 27 and the total to 267.

![Find stock showing 240 boards at headquarters, 17 in one warehouse and none in the other](docs/images/finder.png)

### Edit more than one headquarters

If a player has several headquarters, the **Storage** map and list number them separately for that player. For example, choose **Headquarters 1**, change the boards, then choose **Headquarters 2** and change the coins. Check both coordinates in the review and download once. Each building keeps its own inventory. A player with one headquarters still sees **Headquarters**.

This also works for headquarters added with the in-game cheat in Gold 1.51 and in RttR builds that support it. Save the game after placing the new headquarters. The editor only changes buildings that already exist in the file.

In Gold, a storage edit changes the inventory of the selected building. The editor does not recalculate every player statistic from local stock.

### Find a garrison

The editor opens in **Storage** with headquarters, warehouses and harbors. Select **Military buildings** above the map to see only completed posts. Choose a player or building type, then combine **Free places**, **No coins**, **Coin deliveries off** and **Edited**. The coin filter ignores the armor delivery setting. The map and list show the same results. Select a marker or row to check the owner and coordinates.

| Building | Soldier capacity in both games | Coin capacity in both games |
| --- | ---: | ---: |
| Barracks | 2 | 1 |
| Guardhouse | 3 | 2 |
| Watchtower | 6 | 4 |
| Fortress | 9 | 6 |

A fortress with five soldiers inside and three places reserved has **one free place**. A guardhouse with one coin on order can hold **one more coin**. A watchtower with two reserved places and one dispatched coin can hold four soldiers and three coins on site. Without those claims, it can hold six soldiers and four coins. **No coins** checks physical stock, so it can also find a building waiting for delivery.

To fill a vacancy, choose a **Recruit rank** and press **Add soldier**. To edit a resident, choose a new rank beside that soldier and press **Change rank**, or select **Remove soldier** and confirm with the matching button. Use **Cancel** to discard a selection. Arrow keys alone leave the garrison unchanged. Screen readers can read both the old rank and the new one on the confirmation button and after the change. After the last place fills, focus moves to the recruited rank. **Undo this change** reverses the confirmed action. Keep at least one resident in an occupied post.

- **RttR**. Use **Coin deliveries** to permit or block new shipments. An outstanding coin order locks this switch. Reinforcements, missions, combat, armor and player settings can limit the choices. Check the copy before advancing the game. The simulation may then move troops or spend coins on promotions.
- **Gold**. Set the coin count or turn deliveries off to withdraw requests still waiting for dispatch. Coins on the road still arrive. Requests routed through a harbor can lock the switch. New or transitioning posts can be viewed while the game completes their occupation. Once play resumes, the game can promote soldiers and return excess troops to storage.

If a Gold military record cannot be verified, a warning appears above the filters. The count covers only verified buildings. If the table is unreliable, the editor hides the count and keeps verified storage available. A verified empty map shows **0 / 0**. With no post selected, the change summary spans the full width. You can still open **Help** for instructions on using the map and filters. If filters hide every building, use **Clear filters**.

A change can move a building out of a filter. The details stay on the building you edited. Use **Clear filters** to see it on the map again. **Restore building** removes only that post's edits. Undo follows the order of your actions across all three views. The review includes changes hidden by filters.

![Military buildings with a separate map and garrison details](docs/images/military.png)

### Bulk edits on the military map

1. Filter the map by owner, building type or status. Open **Bulk edits**. A player filter locks the target to that player. Otherwise choose a player explicitly. **All players** can include opponents and still respects the other filters.
2. Select an action. **Fill free places** with generals keeps existing ranks. **Make all soldiers generals** changes the ranks of the present soldiers without recruiting. For example, a guardhouse with a single private and two open places ends with a private and two generals after filling. Converting that original garrison gives just one general.
3. Review the list by map number, owner and coordinates. Each row shows the proposed change or explains why the post will stay as it is. Check for reserved places, outstanding deliveries and rank limits. When converting ranks, the numbers show how many soldiers hold the target rank before and after the change.
4. Confirm with the button showing the action and building count. **Undo this batch** reverses it in one step and keeps earlier changes intact. If you confirm with Enter, release it and press again to undo. After another edit, use the shared **Undo** to work back through your actions.

A restricted conversion skips the entire post. **Keep one defender** leaves the sole armored soldier, or the strongest resident if none wears armor. If two soldiers wear armor, that building is skipped.

| Target | Commands |
| --- | --- |
| Coins | Add one, fill, empty, allow or stop deliveries |
| Garrison | Add one soldier, fill places with a selected rank, change all to the highest or lowest rank, keep one defender |
| Spare armor | Add one, fill, empty, allow or stop deliveries |

**Leather Economy.** When this add-on is active in a supported RttR snapshot, the armor panel below coins shows spare suits, orders, equipped soldiers and free capacity for stock. Barracks, guardhouses, watchtowers and fortresses hold 1, 2, 4 and 6 spare suits. With one suit on order, a fortress can store five more on site. The delivery switch stays locked while an order is pending. The game equips soldiers. A soldier wearing armor keeps their identity and rank. Other eligible soldiers in the same post remain editable.

**Civilian workers in Gold.** Use the worker shortcut to change idle workers or pack donkeys in any verified headquarters, warehouse or harbor. The workers group covers 25 counts. All goods still covers only goods. The game can assign workers and produce new donkeys as soon as play resumes.

### Return to the Roots

1. Save, quit and back up your original. Open or drop the `.sav` file. The file banner should say **Return to the Roots**. A folder can contain both DOS and RttR files.
2. If you are the only human player, the editor selects your headquarters first, then your first available warehouse or harbor if the headquarters is gone. If none of your storage buildings remain, the editor may select another player's building. With multiple human players the editor keeps the original building order. Check the player name and coordinates before editing. Click a numbered marker or choose a building from the list. A harbor appears after construction finishes. A harbor site marks a place to build, and a shipyard builds ships.
3. Edit goods and soldiers or use the **Civilian workers** shortcut to jump to professions. In the English RttR interface, the butcher produces **Meat** and the pig farm produces **Ham**.
4. Check **Available** and **Minimum** before reducing stock. A harbor with 20 boards and 18 available has two reserved. Set the total to 25 and 23 become available. When you set a whole group to one value, the highest minimum in that group applies. If one unit of wood and two boards are reserved, entering zero immediately points to the boards and the minimum of two. Soldiers already wearing armor are protected too.
5. Review the affected players and buildings. If there is one human, the editor flags changes to computer-controlled players, even when the human is in slot two. With multiple humans or none, the review names all affected players. Confirm your backup and download. For `Island.sav` the suggested name is `Island-edited.sav`. Keep both files. Load the copy in the same RttR build, inspect the warehouses, let the simulation advance, save again and reload. RttR 0.9.5 gradually adjusts the number of helpers in each warehouse toward 100.

![Harbor with 25 boards, 23 available and a minimum of two](docs/images/rttr.png)

The supported layouts are the stable 0.9.5 snapshot (9), snapshot 14 and the [ae98f3f4 snapshot](https://github.com/Return-To-The-Roots/s25client/tree/ae98f3f488e688a8d0826e9306087fd374a3c23e) (15). A Nightly build can change the layout. Unknown versions are rejected. The offline HTML includes its own bzip2 codec and requires WebAssembly for compressed SAV files. The uncompressed snapshot limit is 32 MiB.

### Gold Edition

1. Save in a free slot, quit the game and **copy the entire SAVE directory** to a safe place.
2. Select **Open save** and choose `TRANS900.DAT` for slot 1, `TRANS901.DAT` for slot 2, and so on. Alternatively, open or drop the SAVE directory and choose a slot. If the browser cannot select folders, open a single file. Do the same when two copies have identical names, sizes and modification times. The editor keeps those copies out of the list.
3. Pick a numbered building on the map or in the list. Player 1 is labeled **You** by convention. The other player numbers are labeled **Opponent**. Check the owner and coordinates before making changes. With a keyboard, use **Skip to inventory** after the zoom buttons to bypass the map and building list.
4. In Storage, type a count or apply a bulk operation. **Set** replaces each value in the selected group. **Add** increases each value by the specified amount. Adding 10 to all five ranks adds 50 to available stock. Check the review for any extra HQ defenders in Gold. After **Add**, check the building and totals in the confirmation. The amount clears on success. A rejected operation leaves the amount in place for correction. To change deployed units inside a post, switch to [Military buildings](#find-a-garrison).
5. Check the number of affected players and buildings. **Net change in soldiers** totals all your rank edits separately for each player. Expand an inventory in **Changes** and select a row to revisit its field. Use **Go to first invalid quantity** to find an error even in a collapsed group. **Undo** follows the last 100 actions across all players. **Restore original quantities** resets just the selected inventory.
6. Confirm your backup and download the copy. Look in your downloads before selecting **Confirm download**. If the file is missing, choose **Download again**. If a retry fails, the error concerns that attempt. A receipt you already confirmed still covers the same contents. A different set of edits requires a fresh download and confirmation.
7. Compare **Source file** with **DOS filename**. A file such as `TRANS901(1).DAT` may be a different save from `TRANS901.DAT`. Replace only the matching TRANS in the working SAVE directory. Use the exact **DOS filename** from the panel, even if your browser added a number such as `(2)`. Keep all companion files from the same save together.
8. Press F1 in the game, load the same slot and inspect the modified building. If anything is wrong, quit and restore the whole backup.

An in-game check of version 1.1.3 confirmed edits at headquarters and additional warehouses. The automated tests compare exported bytes. Saving to a different slot and loading that slot again is a separate [in-game check](docs/verification.md#manual-acceptance-still-required).

### Storage limits

| Storage inventory | Per field and storage building |
| --- | --- |
| 31 goods, including tools, equipment and boats | 0 to 30,000 |
| Five military ranks, from private to general | 0 to 9,999 |
| Civilian professions and pack donkeys in both games | 0 to 30,000 |
| RttR grapes, wine, hides, leather and armor when enabled | 0 to 30,000 |
| HQ reserve targets, active missions, expedition cargo and storage policies | Preserved |

These limits apply to new edits. In RttR, use the displayed minimum when it exceeds zero. You can keep an original amount above the upper limit. The game has its own population constraints. Start small and keep your backup.

**Gold headquarters.** The field sets the soldiers available for dispatch. Each rank also has a defence reserve. If you change a rank to 100 and its reserve has zero of one, the copy contains 100 available soldiers and one defender. The editor shows the extra defender separately and includes it in the player total in the review. A zero or unchanged value leaves that reserve alone. In the game, compare pages two and three of the HQ book before resuming play. A soldier sent to a post will leave available stock.

A building shows an army warning when its new soldier count exceeds both its original count and 1,000. Going from 990 to 1,010 triggers it. Going from 1,200 to 1,100 does not. The review also warns when the net increase for one player exceeds 1,000 across all buildings. For example, adding 600 soldiers to each of two empty warehouses gives **+1,200**. Moving 600 between warehouses of the same player leaves the net count unchanged. Look for **Army growth > 1,000** at the top of **Changes**. The download button repeats the warning so you can still see it after scrolling past the heading. Scroll inside the review to find the affected players. The advisory leaves the download available. The threshold is a precaution built into the editor. The game has not been tested with these population sizes.

The Storage and Military buildings maps each show the buildings in that view. Zoom up to 400% and pan the map by touch, by scrolling or with the arrow keys while the viewport is focused. Marker colors identify the players in the editor. They may differ in the game. Each marker has an accessible name with its number, owner and coordinates. Each quantity field describes its original value and any active error. In Gold, a broken or ambiguous link between an inventory, building and flag excludes that record from editing. Each export starts from the original bytes. The writer reads the new file back and checks the planned changes against the decoded bytes before requesting a download.

<details>
<summary>View the inventory and change list</summary>

![Map, building totals, selected headquarters, rank icons and edited quantities](docs/images/editor.png)

</details>

## Work in VS Code

[Contributor guide](docs/architecture.md) · [Gold format](docs/savegame-format.md) · [Gold garrisons](docs/gold-military.md) · [RttR format](docs/rttr-format.md) · [RttR garrisons](docs/rttr-military.md) · [Native engine checks](docs/native-military/README.md) · [Test and risk checks](docs/risk.md) · [Version history](docs/changelog.html)

Use Node.js 24 with npm. Unpack the source, then open the folder that contains `package.json` in VS Code. In the integrated terminal run the following command once.

```sh
npm run setup
```

This installs the locked dependencies with `npm ci` and starts Vite on the loopback interface. Later, use `npm start`. Stop the server with Ctrl+C. On Windows, `npm.cmd run setup` also works if PowerShell blocks the npm script. The VS Code task **Install and start editor** provides the same first-run workflow.

### Run the checks

Install Git for the complete check. The project pins Playwright 1.66.1. When updating an existing checkout, run `npm ci` before installing the matching browsers. On a clean Linux CI host, use `npx playwright install --with-deps chromium firefox webkit` for the system dependencies as well.

```sh
npm run browsers
npm run check
```

| Command | Result |
| --- | --- |
| `npm test` | Jest unit tests and component interactions |
| `npm run coverage` | HTML report at `coverage/lcov-report/index.html` plus JSON and LCOV |
| `npm run risk` | Runs fresh coverage and writes scores to `coverage/crap.json` |
| `npm run test:rosters` | Check 10,148 garrison round trips and 106,574 bulk previews |
| `npm run test:pages` | Check release tags, main push results and the HTML digest before publishing |
| `npm run test:risk` | Isolated checks for the scoring and failure rules |
| `npm run test:e2e` | Production build followed by Playwright |
| `npm run test:webkit` | Run ten rounds of the three save selection checks against an existing standalone build |
| `npm run test:docs` | Validates the rules for JSDoc summaries and tags |
| `npm run test:saves -- "/path/to/copies"` | Optional offline comparison against your own known good TRANS files after building |
| `npm run docs` | JSDoc checks and TypeDoc reference at `docs/api/index.html` |
| `npm run build` | Type check, standalone HTML in `dist` and the multilingual Pages site in `dist/site` |
| `npm run preview` | Serve the generated site locally after a build |
| `npm run check` | Formatting, lint, coverage, risk, roster round trips, build, documentation and browser tests |

#### Read a complete browser test report

The full check runs independent stages even after failures in lint, Jest or documentation. It prints each stage's status and saves it to `playwright-report/checks.txt`. A failed build prevents the browser stage from testing stale HTML. Any failed stage makes the whole command fail.

Both Playwright commands run all selected cases after an assertion failure or test timeout. They use zero retries and return a nonzero exit code if any test fails. The standard suite uses one worker on Windows and two on other platforms.

- After `npm run check`, `npm run test:e2e` or `npm run e2e`, open `playwright-report/summary.txt`.
- After `npm run test:webkit`, open `playwright-report/webkit-summary.txt`.

The report lists each failure, timeout, interruption, skipped case and case that did not run. It includes the browser profile, test location, title, first error excerpt when available and errors outside tests. In PowerShell, use `Get-Content -Encoding UTF8 .\playwright-report\summary.txt`. Save a copy before rerunning even a single case. A filtered run replaces the previous report. Check the timestamp and selected count before sharing it.

If an earlier build step fails, Playwright never starts and the previous report may remain. A process crash can prevent a final report. In either case, check the terminal output.

#### Check Find stock

Run the search and component tests, then check row selection, filtered restores and exported bytes in both games. The browser scenarios also check the eight translations at 320 CSS pixels.

```sh
npm test -- --runTestsByPath tests/unit/app/stockSearch.test.ts tests/unit/app/finder.test.ts tests/unit/ui/finder.test.ts
npm run build
npx playwright test tests/e2e/finder.spec.ts
```

#### Check military buildings

Start with the independent DOS and RttR byte fixtures. Run the browser checks against a fresh build. The [verification notes](docs/verification.md) separate codec checks from game-engine acceptance.

```sh
npm test -- 'goldMilitary|goldHeadquarters|goldReserve|reserve.test|watchtowerLimits|rttrMilitary'
npm run build
npx playwright test -g "@military" --workers=1
```

To check the rank selectors at 320 and 1,100 CSS pixels on all five profiles, run the following command after building. The test compares the native width of the selected text and controls with the available space. On Linux, use a font family with regular and bold faces such as DejaVu Sans to exercise the wider fallback.

```sh
npx playwright test tests/e2e/military.spec.ts -g "keeps the Gold rank names|shows long filter names"
```

To reproduce the keyboard checks separately, run `npx playwright test tests/e2e/roster.spec.ts`. The tests use Tab and arrow keys in both games and verify focus after the last vacancy fills.

#### Check a translation

Run the catalog and component checks, then build before starting the browser scenarios. The offline scenarios switch languages while a save is open and compare the entire downloaded file with the expected bytes.

```sh
npm test -- --runTestsByPath tests/unit/catalogs.test.ts tests/unit/ui/editing.test.ts tests/unit/core/InventoryContract.test.ts
npm test -- --runTestsByPath tests/unit/guide.test.ts tests/unit/rttrLabels.test.ts tests/unit/ui/stockMessages.test.ts
npm run build
npx playwright test tests/e2e/interface.spec.ts tests/e2e/offline.spec.ts tests/e2e/publication.spec.ts tests/e2e/rttr.spec.ts
```

#### Reproduce the WebKit selection tests

Build once with `npm run build` after installing dependencies or changing the application. Then run `npm run test:webkit` from the project root. In PowerShell, use `npm.cmd run test:webkit`. Wait for any other browser run to finish first.

The focused run uses one worker for 30 isolated tests. It opens the local HTML without starting a preview server. Each test gets a fresh browser context. Check `playwright-report/webkit/` for the trace, screenshot and, for the disk case, `selected-files.json`. Save diagnostics before repeating the same command.

The full suite also runs these three cases over HTTP. On pull requests and manual runs, the `windows-webkit` job checks the 30 offline cases on Windows, then runs the opening, interface and RttR suites over HTTP in desktop WebKit and the iPhone 13 profile. The same job checks stock search, rank selectors, military batches and the alignment of the filters and review counts in all three Windows profiles. It also checks inventory label contrast in Firefox with Windows fonts. A failure in the offline batch does not cancel the HTTP batch.

#### Check a drop at startup

The startup tests deliver file events before the first paint. The browser tests check the transferred names, the cancellation of the default browser action and the result shown by the editor. Stop any running preview server on port 4173 before checking a fresh build.

```sh
npm test -- --runTestsByPath tests/unit/ui/startup.test.ts
npm run build
npx playwright test --project=ios --workers=1 -g "a dropped save|switches the landing screen"
```

#### Other focused checks

After `npm run build`, check the RttR inventory order, reserved goods and the two layout widths that failed in CI. The `@patch203` filter runs two reservation tests in each of the five browser profiles. Follow up with `npm run check` for the full suite.

```sh
npm test -- --runTestsByPath tests/unit/guide.test.ts tests/unit/rttrWireOrder.test.ts tests/unit/rttrVocabulary.test.ts tests/unit/ui/stockMessages.test.ts
npx playwright test tests/e2e/rttr.spec.ts -g "@patch203" --workers=1
npm run test:pages
npx playwright test tests/e2e/interface.spec.ts -g "keeps both screens usable at (320|941) CSS pixels"
npx playwright test -g "army warning outside|army advisory and download|skips all 200|indistinguishable|one millisecond separates|finishes the offline folder picker|uses the selected slot"
```

When a browser test fails in Actions, open the run summary and look for **Playwright failures**. If the runner produced a JSON report, the summary lists up to 25 failures with the profile, test, source location and first error. The failure artifact includes the complete text report when available. A crash before the report is written can leave only the job log.

Failed runs of the full suite keep screenshots, traces and error descriptions under `test-results/`. Open a trace with `npx playwright show-trace path/to/trace.zip`. GitHub Actions retains these diagnostics for seven days on failed runs. Run only the synthetic fixtures in public CI.

Browser tests use synthetic save records with independently specified byte positions. All scenarios run in Chromium, Firefox, WebKit and the Pixel 7 and iPhone 13 profiles. The suite exercises both the local preview and direct offline downloads. Phone profiles simulate browser behavior. Physical device and in-game acceptance are separate checks.

## Publish a release and update GitHub Pages

A release gives players the offline HTML file. The **Publish Pages** workflow updates the website in a separate step. For version 2.3.0, use the same commit, tag and asset throughout.

1. After both pull request jobs pass, merge the reviewed changes into `main`. Wait for the **Check editor** push run on that exact merge or squash commit. The Windows job runs on pull requests and manual checks only. It also checks the stock finder and keyboard garrison controls in Firefox and both WebKit profiles. Start with a clean checkout of that commit on `main`. Run `npm ci`, `npm run browsers` and `npm run check` with Node.js 24.
2. Copy `dist/Settlers-II-Gold-editor.html` to `dist/Settlers-II-Editor-v2.3.0.html`. Open the copy offline and try the example. Keep the generated `dist` directory out of Git. The local build writes `dist/standalone.json` to catch stale files before generating the site. Upload only the versioned HTML to the release.
3. If `v2.3.0` already exists, verify that it points to the checked commit. Otherwise create and push the annotated tag with `git tag -a v2.3.0 -m "Settlers II Savegame Editor 2.3.0"` and `git push origin v2.3.0`.
4. In **Releases**, start a release for `v2.3.0` or edit its existing draft. Paste the contents of [the release notes](.github/release-notes/v2.3.0.md) into the description, attach `Settlers-II-Editor-v2.3.0.html` and publish the release. A draft or a tag alone cannot be deployed.
5. Set the Pages source to **GitHub Actions**. In **Actions**, select **Publish Pages**, then **Run workflow**. Choose branch `main` and enter `v2.3.0` as the tag. The workflow resolves the tag and checks the latest **Check editor** push to `main` for that exact SHA. A pull request check or a manual run cannot satisfy this step. If the check is pending, wait for it to pass, then launch **Publish Pages** again. The workflow rebuilds that commit with the locked dependencies and compares the SHA-256 of the standalone HTML with the downloaded attachment. A mismatch stops the workflow before upload. If the attachment is wrong, rebuild from the tagged commit and compare the files before correcting the release. Never move a published tag.
6. After deployment, open the [French editor](https://hylmarj.github.io/settlers2-savegame-editor/fr/), its [guide with five French screenshots](https://hylmarj.github.io/settlers2-savegame-editor/fr/guide/) and the [sitemap](https://hylmarj.github.io/settlers2-savegame-editor/sitemap.xml). Check the version in the editor and try **Chercher des stocks** (Find stock) in the example. See [how the site is built](docs/architecture.md#build-the-public-site) for local checks and optional search verification.

### How the site checks the editor

Running `node scripts/site.mjs` alone requires the standalone HTML and its build receipt from the same version. Run `npm run build` to regenerate both. The receipt is local bookkeeping. During deployment the expected digest is computed independently from a fresh build of the checked commit. The website adds localized navigation and metadata, so its final index page has different bytes from the offline file.

## Scope and license

This unofficial fan utility edits DOS 1.51 transport files and the three RttR layouts above. It does not convert between games or extract archives. Soldiers away on duty cannot be edited. The game controls staffing after loading. The project includes original illustrations and synthetic test data. It contains no game installation, proprietary game artwork or personal saved games.

Copyright (c) 2026 hylmarj. The original editor code, illustrations and documentation are available under the [MIT License](LICENSE). The bundled Preact library has its own [MIT notice](docs/notices/Preact.txt). The [bzip2 license](third-party/bzip2/LICENSE) covers the embedded compression module. The standalone HTML retains all three notices. The project license grants no rights to the game, its trademarks or its assets.

See the [audit follow-up](docs/audit-response.md) for prior regression checks and the [verification notes](docs/verification.md) for test results, platform coverage and remaining manual checks.
