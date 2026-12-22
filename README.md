# The Settlers II Gold Edition savegame editor

**[Open the editor in your browser](https://hylmarj.github.io/settlers2-savegame-editor/)** · [Download the latest offline version](https://github.com/hylmarj/settlers2-savegame-editor/releases/latest)

Edit supplies and soldiers in **The Settlers II Gold Edition for DOS 1.51**. Pick a headquarters, warehouse or harbor on the map, review changes across players and download a verified copy of the TRANS file. Your save stays on your device.

**Back up your entire SAVE folder before editing.** To try the editor without a save, select **Try an example**. Downloads are disabled in the example.

## Choose a language

Version 1.2.0 adds German, Polish and Spanish. The language menu shows each language by its native name. You can switch while editing, even halfway through typing a quantity. Your selected building stays visible in the list, and you keep your drafts and undo history.

| Open the editor | Guide with screenshots | Instructions on GitHub |
| --- | --- | --- |
| [English](https://hylmarj.github.io/settlers2-savegame-editor/) | [Guide](https://hylmarj.github.io/settlers2-savegame-editor/guide/) | [Edit a saved game](#edit-a-saved-game) |
| [Čeština](https://hylmarj.github.io/settlers2-savegame-editor/cs/) | [Návod](https://hylmarj.github.io/settlers2-savegame-editor/cs/guide/) | [Jak upravit uloženou pozici](docs/quickstart-cs.md) |
| [Русский](https://hylmarj.github.io/settlers2-savegame-editor/ru/) | [Руководство](https://hylmarj.github.io/settlers2-savegame-editor/ru/guide/) | [Как изменить сохранение](docs/quickstart-ru.md) |
| [Українська](https://hylmarj.github.io/settlers2-savegame-editor/uk/) | [Посібник](https://hylmarj.github.io/settlers2-savegame-editor/uk/guide/) | [Як змінити збереження](docs/quickstart-uk.md) |
| [Deutsch](https://hylmarj.github.io/settlers2-savegame-editor/de/) | [Anleitung](https://hylmarj.github.io/settlers2-savegame-editor/de/guide/) | [Spielstand bearbeiten](docs/quickstart-de.md) |
| [Polski](https://hylmarj.github.io/settlers2-savegame-editor/pl/) | [Poradnik](https://hylmarj.github.io/settlers2-savegame-editor/pl/guide/) | [Jak edytować zapis gry](docs/quickstart-pl.md) |
| [Español](https://hylmarj.github.io/settlers2-savegame-editor/es/) | [Guía](https://hylmarj.github.io/settlers2-savegame-editor/es/guide/) | [Cómo editar una partida](docs/quickstart-es.md) |

On the website, changing languages updates the address without reloading the editor. Bookmark or share that address to open the editor in the same language. Back and Forward restore the language of earlier section links. The link carries no save data. You can read the guides without JavaScript.

![Welcome screen with the original village illustration and save picker](docs/images/welcome.png)

## Use the editor offline

Download **Settlers-II-Editor-v1.2.0.html** under **Assets** in [release 1.2.0](https://github.com/hylmarj/settlers2-savegame-editor/releases/tag/v1.2.0). Open the downloaded file directly in a modern browser. It starts in English and includes all seven languages, the illustrations and the built-in help. You can disconnect from the internet before opening it.

GitHub also lists source archives. Their development page needs Vite. To build a standalone copy from source, run `npm ci` and `npm run build`, then open `dist/Settlers-II-Gold-editor.html`.

## Edit a saved game

1. Save in a free slot, quit the game and **copy the entire SAVE directory** to a safe place.
2. Select **Open save** and choose `TRANS900.DAT` for slot 1, `TRANS901.DAT` for slot 2, and so on. Alternatively, open or drop the SAVE directory and choose a slot. If the browser cannot select folders, open a single file. Do the same when two copies have identical names, sizes and modification times. The editor keeps those copies out of the list.
3. Pick a numbered building on the map or in the list. Player 1 is labeled **You** by convention. The other player numbers are labeled **Opponent**. Check the owner and coordinates before making changes. With a keyboard, use **Skip to inventory** after the zoom buttons to bypass the map and building list.
4. Type a count or apply a bulk operation. **Set** replaces each value in the selected group. **Add** increases each value by the specified amount. Adding 10 to all five ranks adds 50 soldiers. After **Add**, check the building and totals in the confirmation. The amount clears on success. A rejected operation leaves the amount in place for correction.
5. Check the number of affected players and buildings. **Net change in soldiers** totals all your rank edits separately for each player. Expand an inventory in **Changes** and select a row to revisit its field. Use **Go to first invalid quantity** to find an error even in a collapsed group. **Undo** follows the last 100 actions across all players. **Restore original quantities** resets just the selected inventory.
6. Confirm your backup and download the copy. Look in your downloads before selecting **Confirm download**. If the file is missing, choose **Download again**. If a retry fails, the error concerns that attempt. A receipt you already confirmed still covers the same contents. A different set of edits requires a fresh download and confirmation.
7. Compare **Source file** with **DOS filename**. A file such as `TRANS901(1).DAT` may be a different save from `TRANS901.DAT`. Replace only the matching TRANS in the working SAVE directory. Use the exact **DOS filename** from the panel, even if your browser added a number such as `(2)`. Keep all companion files from the same save together.
8. Press F1 in the game, load the same slot and inspect the modified building. If anything is wrong, quit and restore the whole backup.

An in-game check of version 1.1.3 confirmed edits at headquarters and additional warehouses. The automated tests compare exported bytes. Saving to a different slot and loading that slot again is a separate [in-game check](docs/verification.md#manual-acceptance-still-required).

### What can change

| Inventory | Per field and building |
| --- | --- |
| 31 goods, including tools, equipment and boats | 0 to 30,000 |
| Five military ranks, from private to general | 0 to 9,999 |
| Workers, separate reserves and units in the field | Preserved |

These limits apply to new edits. An original amount above a limit can be preserved. The game has its own population constraints. Start small and keep your backup. The headquarters may move some soldiers into its reserve after loading.

A building shows an army warning when its new soldier count exceeds both its original count and 1,000. Going from 990 to 1,010 triggers it. Going from 1,200 to 1,100 does not. The review also warns when the net increase for one player exceeds 1,000 across all buildings. For example, adding 600 soldiers to each of two empty warehouses gives **+1,200**. Moving 600 between warehouses of the same player leaves the net count unchanged. Look for **Army growth > 1,000** at the top of **Changes**. The download button repeats the warning so you can still see it after scrolling past the heading. Scroll inside the review to find the affected players. The advisory leaves the download available. The threshold is a precaution built into the editor. The game has not been tested with these population sizes.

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
| `npm run test:risk` | Isolated checks for the scoring and failure rules |
| `npm run test:e2e` | Production build followed by Playwright |
| `npm run test:webkit` | Run ten rounds of the three save selection checks against an existing standalone build |
| `npm run test:docs` | Validates the rules for JSDoc summaries and tags |
| `npm run test:saves -- "/path/to/copies"` | Optional offline comparison against your own known good TRANS files after building |
| `npm run docs` | JSDoc checks and TypeDoc reference at `docs/api/index.html` |
| `npm run build` | Type check, standalone HTML in `dist` and the multilingual Pages site in `dist/site` |
| `npm run preview` | Serve the generated site locally after a build |
| `npm run check` | Formatting, lint, coverage, risk, build, documentation and browser tests |

#### Check a translation

Run the catalog and component checks, then build before starting the browser scenarios. The offline scenarios switch languages while a save is open and compare the entire downloaded file with the expected bytes.

```sh
npm test -- --runTestsByPath tests/unit/catalogs.test.ts tests/unit/ui/editing.test.ts tests/unit/core/InventoryContract.test.ts
npm run build
npx playwright test tests/e2e/interface.spec.ts tests/e2e/offline.spec.ts tests/e2e/publication.spec.ts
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

## Publish a release and update GitHub Pages

A release gives players the offline HTML file. The **Publish Pages** workflow updates the website in a separate step. For version 1.2.0, use the same commit, tag and asset throughout.

1. Merge the reviewed changes into `main` and wait for **Check editor** to pass. Start with a clean checkout of that commit on `main`. Run `npm ci`, `npm run browsers` and `npm run check` with Node.js 24.
2. Copy `dist/Settlers-II-Gold-editor.html` to `dist/Settlers-II-Editor-v1.2.0.html`. Open the copy offline and try the example. Keep the generated `dist` directory out of Git.
3. If `v1.2.0` already exists, verify that it points to the checked commit. Otherwise create and push the annotated tag with `git tag -a v1.2.0 -m "Settlers II Savegame Editor 1.2.0"` and `git push origin v1.2.0`.
4. In **Releases**, start a release for `v1.2.0` or edit its existing draft. Paste the contents of [the release notes](.github/release-notes/v1.2.0.md) into the description, attach `Settlers-II-Editor-v1.2.0.html` and publish the release. A draft or a tag alone cannot be deployed.
5. Set the Pages source to **GitHub Actions**. In **Actions**, select **Publish Pages**, then **Run workflow**. Choose branch `main` and enter `v1.2.0` as the tag. The workflow downloads the published HTML and builds the site with the generator and guides from that tag.
6. After deployment, open a [localized editor](https://hylmarj.github.io/settlers2-savegame-editor/de/), its [guide](https://hylmarj.github.io/settlers2-savegame-editor/de/guide/) and the [sitemap](https://hylmarj.github.io/settlers2-savegame-editor/sitemap.xml). See [how the site is built](docs/architecture.md#build-the-public-site) for local checks and optional search verification.

## Scope and license

This unofficial fan utility supports The Settlers II Gold Edition for DOS 1.51. Other file formats, remakes and archive extraction are outside its scope. The project includes original illustrations and synthetic test data. It contains no game installation, proprietary game artwork or personal saved games.

Copyright (c) 2026 hylmarj. The original editor code, illustrations and documentation are available under the [MIT License](LICENSE). The bundled Preact library has its own [MIT notice](docs/notices/Preact.txt). The standalone HTML retains both notices. The project license grants no rights to the game, its trademarks or its assets.

See the [audit follow-up](docs/audit-response.md) for prior regression checks and the [verification notes](docs/verification.md) for test results, platform coverage and remaining manual checks.
