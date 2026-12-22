# The Settlers II Gold Edition savegame editor

**[Open the editor in your browser](https://hylmarj.github.io/settlers2-savegame-editor/)** · [Download the latest offline version](https://github.com/hylmarj/settlers2-savegame-editor/releases/latest)

Edit supplies and soldiers in **The Settlers II Gold Edition for DOS 1.51**. Pick a headquarters, warehouse or harbor on the map, review changes across players and download a verified copy of the TRANS file. Your save stays on your device.

**English** · [Česky](docs/quickstart-cs.md) · [По-русски](docs/quickstart-ru.md) · [Українською](docs/quickstart-uk.md)

The editor starts in English. Use **EN**, **CS**, **RU** or **UK** in the top right at any time. Switching languages keeps your selected player, building, unfinished entries and undo history. All four languages work offline.

![Welcome screen with the original village illustration and save picker](docs/images/welcome.png)

**Use a backup of your SAVE folder.** An in-game check of version 1.1.3 confirmed edits at headquarters and additional warehouses. The automated tests compare exported bytes. Saving to a different slot and loading that slot again is a separate [in-game check](docs/verification.md#manual-acceptance-still-required).

## Open the editor

Use the [online editor](https://hylmarj.github.io/settlers2-savegame-editor/) or download **Settlers-II-Editor-v1.1.6.html** under **Assets** in [Releases](https://github.com/hylmarj/settlers2-savegame-editor/releases). Open the downloaded file directly in a modern browser. It contains the application, illustrations and all language files. You can disconnect from the internet before opening it.

Select **Try an example** to explore the map and inventories with fictional data. Downloads are disabled in the example.

The source archives contain the development page, which needs Vite. To build a standalone copy from source, run `npm ci` and `npm run build`, then open `dist/Settlers-II-Gold-editor.html`.

## Edit a saved game

1. Save in a free slot, quit the game and **copy the entire SAVE directory** to a safe place.
2. Select **Open save** and choose `TRANS900.DAT` for slot 1, `TRANS901.DAT` for slot 2, and so on. Alternatively, open or drop the SAVE directory and choose a slot. If the browser cannot select folders, open a single file. Do the same when two copies have identical names, sizes and modification times. The editor keeps those copies out of the list.
3. Pick a numbered building on the map or in the list. Player 1 is labeled **You** by convention. The other player numbers are labeled **Opponent**. Check the owner and coordinates before making changes. With a keyboard, use **Skip to inventory** after the zoom buttons to bypass the map and building list.
4. Type a count or apply a bulk operation. **Set** replaces each value in the selected group. **Add** increases each value by the specified amount. Adding 10 to all five ranks adds 50 soldiers. After **Add**, check the building and totals in the confirmation. The amount clears on success. A rejected operation leaves the amount in place for correction.
5. Check the number of affected players and buildings. **Net change in soldiers** totals all your rank edits separately for each player. Expand an inventory in **Changes** and select a row to revisit its field. Use **Go to first invalid quantity** to find an error even in a collapsed group. **Undo** follows the last 100 actions across all players. **Restore original quantities** resets just the selected inventory.
6. Confirm your backup and download the copy. Look in your downloads before selecting **Confirm download**. If the file is missing, choose **Download again**. If a retry fails, the error concerns that attempt. A receipt you already confirmed still covers the same contents. A different set of edits requires a fresh download and confirmation.
7. Compare **Source file** with **DOS filename**. A file such as `TRANS901(1).DAT` may be a different save from `TRANS901.DAT`. Replace only the matching TRANS in the working SAVE directory. Use the exact **DOS filename** from the panel, even if your browser added a number such as `(2)`. Keep all companion files from the same save together.
8. Press F1 in the game, load the same slot and inspect the modified building. If anything is wrong, quit and restore the whole backup.

### What can change

| Inventory | Per field and building |
| --- | --- |
| 31 goods, including tools, equipment and boats | 0 to 30,000 |
| Five military ranks, from private to general | 0 to 9,999 |
| Workers, separate reserves and units in the field | Preserved |

These limits apply to new edits. An original amount above a limit can be preserved. The game has its own population constraints. Start small and keep your backup. The headquarters may move some soldiers into its reserve after loading.

The local army warning appears when the total for one building increases above 1,000. The review also warns when the net increase for one player exceeds 1,000 across all buildings. For example, adding 600 soldiers to each of two empty warehouses gives **+1,200**. Moving 600 between warehouses of the same player leaves the net count unchanged. Look for **Army growth > 1,000** at the top of **Changes**. The download button repeats the warning so you can still see it after scrolling past the heading. Scroll inside the review to find the affected players. The advisory leaves the download available. The threshold is a precaution built into the editor. The game has not been tested with these population sizes.

The road map helps locate headquarters, warehouses and harbors. Zoom up to 400% and pan the map by touch, by scrolling or with the arrow keys while the viewport is focused. Marker colors identify the players in the editor. They may differ in the game. Each marker has an accessible name with its number, owner and coordinates. Each quantity field describes its original value, preceded by any active error. A broken or ambiguous link between an inventory, building and flag excludes that record from editing. Each export starts from the original bytes. The writer reads the new file back and compares every changed byte with the planned edits before requesting a download.

<details>
<summary>View the inventory and change list</summary>

![Map, building totals, selected headquarters, rank icons and edited quantities](docs/images/editor.png)

</details>

## Work in VS Code

[Contributor guide](docs/architecture.md) · [Binary format](docs/savegame-format.md) · [Test and risk checks](docs/risk.md) · [Version history](docs/changelog.html)

Use Node.js 24 with npm. Unpack the source, then open the folder that contains `package.json` in VS Code. In the integrated terminal run the following command once.

```sh
npm run setup
```

This installs the locked dependencies with `npm ci` and starts Vite on the loopback interface. Later, use `npm start`. Stop the server with Ctrl+C. On Windows, `npm.cmd run setup` also works if PowerShell blocks the npm script. The VS Code task **Install and start editor** provides the same first-run workflow.

### Run the checks

Install Git for the complete check. Version 1.1.6 uses Playwright 1.66.1. When updating an existing checkout, run `npm ci` before installing the matching browsers. On a clean Linux CI host, use `npx playwright install --with-deps chromium firefox webkit` for the system dependencies as well.

```sh
npm run browsers
npm run check
```

| Command | Result |
| --- | --- |
| `npm test` | Jest unit tests and component interactions |
| `npm run coverage` | HTML report at `coverage/lcov-report/index.html` plus JSON and LCOV |
| `npm run risk` | Runs fresh coverage and writes scores to `coverage/crap.json` |
| `npm run test:risk` | Isolated checks for the scoring and failure rules |
| `npm run test:e2e` | Production build followed by Playwright |
| `npm run test:webkit` | Run ten rounds of the three save selection checks against an existing standalone build |
| `npm run test:docs` | Validates the rules for JSDoc summaries and tags |
| `npm run test:saves -- "/path/to/copies"` | Optional offline comparison against your own known good TRANS files after building |
| `npm run docs` | JSDoc checks and TypeDoc reference at `docs/api/index.html` |
| `npm run build` | Type check and self-contained HTML in `dist` |
| `npm run check` | Formatting, lint, coverage, risk, build, documentation and browser tests |

#### Check a translation

Run the catalog and component checks, then build before starting the browser scenarios. The offline scenarios switch languages while a save is open and compare the entire downloaded file with the expected bytes.

```sh
npm test -- --runTestsByPath tests/unit/catalogs.test.ts tests/unit/ui/editing.test.ts tests/unit/core/InventoryContract.test.ts
npm run build
npx playwright test tests/e2e/interface.spec.ts tests/e2e/offline.spec.ts
```

#### Reproduce the WebKit selection tests

Build once with `npm run build` after installing dependencies or changing the application. Then run `npm run test:webkit` from the project root. In PowerShell, use `npm.cmd run test:webkit`. Wait for any other browser run to finish first.

The focused run uses one worker and one WebKit instance for 30 isolated tests. It opens the local HTML without starting a preview server. Each test still gets a fresh browser context. The first failure stops the run and returns a nonzero exit code. Check `playwright-report/webkit/` for the trace, screenshot and, for the disk case, `selected-files.json`. A process that cannot start may leave only terminal output. Save diagnostics before repeating the same command.

The full suite also runs these three cases over HTTP. On Windows it uses one worker and stops on the first failure to avoid restarting a failing worker repeatedly. Other platforms use two workers. On pull requests and manual runs, the `windows-webkit` job checks the 30 offline cases on Windows, then runs the opening and interface suites over HTTP in desktop WebKit and the iPhone 13 profile.

#### Check a drop at startup

The startup tests deliver file events before the first paint. The browser tests check the transferred names, the cancellation of the default browser action and the result shown by the editor. Stop any running preview server on port 4173 before checking a fresh build.

```sh
npm test -- --runTestsByPath tests/unit/ui/startup.test.ts
npm run build
npx playwright test --project=ios --workers=1 -g "a dropped save|switches the landing screen"
```

#### Other focused checks

To check the layouts, keyboard shortcut and file choices fixed in 1.1.4, first run `npm run build`. Then run the focused browser tests below. The full `npm run check` still covers all five profiles.

```sh
npx playwright test -g "941 CSS pixels|army warning outside|army advisory and download|skips all 200|indistinguishable|one millisecond separates|finishes the offline folder picker|uses the selected slot"
```

Failed runs of the full suite keep screenshots, traces and error descriptions under `test-results/`. Open a trace with `npx playwright show-trace path/to/trace.zip`. GitHub Actions retains these diagnostics for seven days on failed runs. Run only the synthetic fixtures in public CI.

Browser tests use synthetic save records with independently specified byte positions. All scenarios run in Chromium, Firefox, WebKit and the Pixel 7 and iPhone 13 profiles. The suite exercises both the local preview and direct offline downloads. Phone profiles simulate browser behavior. Physical device and in-game acceptance are separate checks.

## Scope

This is an unofficial fan utility for The Settlers II Gold Edition. Other file formats, remakes and archive extraction are outside its scope. The project includes original illustrations and synthetic test data. No game installation, proprietary graphics, or personal saved game is included. The standalone build includes the Preact license notice.

The [audit follow-up](docs/audit-response.md) maps each issue to its regression checks. See the [version 1.1.6 verification notes](docs/verification.md) for the test results, platform coverage and remaining manual checks.
