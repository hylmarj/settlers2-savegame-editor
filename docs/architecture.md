# Contributing to the editor

Open the folder containing `package.json` in VS Code. Run **Tasks: Run Task** and choose **Install and start editor** the first time. Use **Start editor** on later runs. The Vite server runs until you stop the task. Run **Install Playwright browsers** once before **Run all checks** and again after upgrading Playwright.

## How a save moves through the editor

1. **Open.** `src/ui/App.tsx` creates one `OpenController`. File picks and drops both use `src/files` to identify a slot and read its bytes. Each request owns a distinct loading state. A late read cannot replace a newer file, a cancelled request or the demo. Only a successful import exposes a document.
2. **Decode.** `openSave` selects an implementation of `EditableSave` from the signature. `SaveGame` validates Gold with `TransportNetwork` and `StorageIndex`. `RttrSave` binds the container to its snapshot, object graph and two independent ownership checks. Both expose an immutable `World`. Only the format implementation knows the binary addresses.
3. **Select.** `src/app/EditorDocument.ts` combines a `BuildingIndex` for navigation and an `EditSession` for all players. Construct it with `EditorDocument.fromGame(game, sourceName)`. Its world comes from that game alone. The document remembers the last selection per player. The example in `src/app/Demo.ts` uses `EditorDocument.demo(world)` without a backing save.
4. **Edit.** `src/domain` keeps raw input, including unfinished values. Each edit replaces one inventory draft. Typing in the same field forms one undo step until committed. Switching buildings commits the current gesture. Changing language keeps the document and its history alive.
5. **Export.** `EditSession.changes()` validates every edited building. The active codec creates a `PatchPlan` for DOS or a `StockPatch` for RttR and applies it to a fresh copy of the input. It decodes the copy again, checks each inventory and rejects any byte change outside the approved fields. Only then can `src/files/transfer.ts` offer a local download. The browser controls where the file ends up.
6. **Confirm.** `EditorDocument.prepareDownload()` records a pending fingerprint if the dispatched edits are still current and have no matching receipt. `confirmSaved()` records the user's acknowledgement. A failed or cancelled browser transfer can be silent. Closing or replacing an unconfirmed, dirty document still requires permission to discard it.

[ExportPanel](../src/ui/ExportPanel.tsx) keeps the backup checkbox separate from the result of a download. `BackupNotice` only renders the source backup choice and target filename, or the explanation for the demo. A receipt belongs to a verified revision. A dispatch error belongs to one attempt. Repeating a confirmed download can fail while the earlier receipt remains valid. The panel shows only the error in this case. Clearing the receipt would trigger an unnecessary discard prompt. A successful retry of the same revision clears the error without asking the user to confirm the same bytes again.

### Format boundaries

A codec owns the original byte snapshot for the life of a document. The shared session addresses a change by stable storage ID and key. A DOS inventory ID is its table slot. An RttR inventory ID is the object ID, independent of the order in which the map introduces the building. Neither is the marker number.

`ItemId` remains the original DOS catalog. `StockKey` is its union with the optional RttR keys. An unavailable item has no property. The batch selector, field list and review use the same set of keys. Preserve vector positions in `layout.ts` even for inactive entries. New jobs need labels in `src/i18n/rttr.ts`, artwork and a wire assertion independent of the reader.

See [the RttR format notes](rttr-format.md) before extending a version gate. New revisions need real engine round trips. A new game only needs another implementation of the small codec interface, a dispatch rule, filename policy and presentation metadata. Keep decoding out of the controller and rendering out of the binary reader.

### Rules for extending the editor

- Keep the original file name separate from the DOS destination. Only the original identifies the particular copy the user selected.
- Use `OwnedPoint` for ownership and map coordinates. A building and its entrance flag lie on different tiles. Their shared fields do not make a building a flag.
- Call document methods from the workspace. Its `SessionView` exposes only queries to TypeScript callers. It is a compile-time boundary. The runtime object still implements the editing commands. Each command finishes its state changes before notifying observers through `ChangeSignal`. The open coordinator publishes screen transitions separately. A keystroke leaves the file picker and page header alone.
- Keep a distinct input element for each inventory. Even when two fields display the same number, the browser may still remember a previous edit. `Workspace` changes the inventory key on selection. The document owns the independent, cross-building Undo button.
- Cache per-inventory summaries by immutable revision. Each draft owns a stable `entries` array, even if it is empty. Sharing an empty array across buildings would let `summarizeStock` reuse the wrong building's counts. A cached fingerprint describes a specific set of edits. Read it again after changing a draft. Undo can return to a confirmed set. Unconfirmed downloads expire on the next change of contents.
- Keep all change groups accessible. Above one full inventory of edits, only the selected and invalid groups expand automatically. A manual toggle takes precedence. Selection and validation still operate on the full session, including collapsed groups.

### Keep the current selection in view

The map and directory each own a scrollable viewport. `observeViewport` follows a visible selection across container resizes. It suspends realignment when the player deliberately scrolls the selection out of view. Browsers without `ResizeObserver` use the window resize event. Unmounting the view removes the subscriptions.

A language switch can change row heights without resizing the list itself. For example, the fifth building in the demo could end up below the visible area when switching from English to Ukrainian at 1348 by 926 CSS pixels. `App` sets `lang` directly on `main` during the render so the browser applies `:lang()` rules before `Overview` measures the selected row in its layout effect. Updating only `document.documentElement.lang` in the parent effect is too late. Keep the dictionary in the dependency list in `Overview` so it measures again after each switch. Adjust only the list's scroll position. Moving the whole page would also move the active inventory.

The [language regression test](../tests/e2e/interface.spec.ts) selects marker 5 by its displayed number and checks that the full selected row stays inside the directory as the language changes. A visibility assertion alone misses a row clipped by its parent. The same test measures each word on the Undo button because a translation may wrap at a space but must not break in the middle of a word.

The Changes shortcut targets a stationary wrapper around the sticky review panel. At the end of the page, the panel can slide behind the building toolbar. A link to that moving target could leave the top of the player warning obscured in Firefox. The wrapper spans the full inventory column so fragment navigation can bring the panel back under the toolbar.

The inventory shortcut is a native button after the zoom controls. Browsers can omit ordinary links from the Tab sequence. `RoadMap` places the button. `Overview` knows which field to focus in the current inventory. A focus event selects its text and requests the nearest visible position. No document command runs until the text changes. When changing the sticky toolbar or field margins, check both the active element and the pixels visible above it.

The directory treats keyboard focus separately from activation. A row receiving visible keyboard focus scrolls just enough to expose its full height, without choosing the building. A pointer press leaves the target in place. The bulk amount requests the nearest visible position on focus, just like the quantity fields. Check nested scrolling and toolbar occlusion by sampling both edges as well as the center.

The map marker's visible number belongs in its accessible name. The quantity field points to the original count and, while invalid, the localized validation hint first. Keep the decorative rank prefix outside the referenced element. Browser engines can include CSS-generated text in an accessible description even when jsdom omits it.

### Keep the imported quantities and their owner together

A storage slot is local to one save. Supply the original building object passed to the session. A clone with identical stock and the same slot number is rejected. Retrieve the current building from the document or call `doc.index.get(id)` on its own index.

```ts
const building = doc.index.get(doc.selected.id);
const imported = doc.session.originalStock(building);
const before = imported.boards;
doc.edit('boards', '1200');
doc.commit();
const after = doc.session.value(building.id, 'boards');
```

`EditSession.originalStock` checks the object against the slot's original reference. The reference establishes identity only. All quantities come from the draft's frozen import snapshot. `summarizeStock` checks the source on every call, including cache hits. Otherwise the first lookup could contaminate later results, or a cache hit could conceal a foreign record. `armyChange` checks the remaining buildings even after encountering an invalid rank.

### Review a change in army size

`summarizeStock` provides the original and current soldier counts for one building. `armyChange` sums their differences over the buildings returned by `BuildingIndex.forOwner`. An unfinished rank makes only that owner's delta unknown. Quantities in other categories do not affect the calculation. Reductions offset increases, so a transfer between buildings cannot inflate the total.

A building triggers a warning only when its new total exceeds both 1,000 and its original total. A player triggers a warning only when the net increase across that player's inventories exceeds 1,000. For example, two increases of 600 in empty warehouses trigger only the player warning. Neither changes export validation. [armyRows](../src/app/armyRows.ts) evaluates each affected player once per render. It passes the same warning flag to the heading and the player breakdown. Only the breakdown scrolls with the change list. The download button uses `aria-describedby` to reference the warning in the heading whenever it appears. The same text appears inside the button because the heading can scroll behind the toolbar even on a desktop. [The stylesheet](../src/styles/army.css) reserves the full content height for wrapped labels. On a retry it drops the decorative arrow to fit the longer verb alongside the warning. The second copy uses `aria-hidden` so it neither changes the accessible name nor repeats the description. This also works without the CSS relational selector `:has()`. A short laptop has a different constraint. Between 741 and 800 CSS pixels in height, the sticky panel uses a smaller vertical gap so the wrapped receipt and the warning fit together. Check the panel after the file is requested and before the user confirms receipt. An automatic scroll to the button can hide a clipped edge.

### Which number identifies a building?

Use `Building.id` for edits. This is the storage record number. Deleted records leave gaps. The building table has its own `buildingId`, and the map uses a one-based number assigned after sorting. In the synthetic fixture, the second map marker refers to storage record 3. Using its zero-based index in the sorted list would edit storage record 1, which belongs to another player.

The following example works with the synthetic fixture in `tests/fixtures/createSave.ts`. Production code gets the selected ID from the document.

```ts
const game = SaveGame.open(createSave());
const session = new EditSession(game.world.buildings);
session.edit(3, 'boards', '1200');
session.commit();
const copy = game.export(session.changes());
```

## Choosing where to make a change

### Add a quantity or a rank

Verify the field against the [save format](savegame-format.md) first. Use an independent byte position in the synthetic fixture so a wrong offset in the reader and writer cannot pass a round trip unnoticed. Review the byte displacement and the labels in every language in `tests/fixtures/inventoryContract.ts` separately. Keep this table independent of the UI catalogs and production offsets. Add a case that proves the exported bytes change only at that position.

Add goods to the matching section in `src/model/sections.ts` and ranks to `src/model/items.ts`. Add the explicit displacement to `src/core/stockOffsets.ts`. Check the constants in `src/model/quantityLimits.ts`, the field selection in `src/model/limits.ts`, the bulk groups, all language catalogs and the artwork in `src/icons`. Display order can change independently of the binary layout. If another game version stores a field differently, identify that layout before accepting writes.

### Add a bulk operation

Extend `BulkMode` and `prepareBatch` in `src/domain`. Calculate all proposed values before publishing one new draft. Write tests for a rejected batch, an unchanged batch and undo after a successful batch. A failed operation must preserve both the current text and undo history. Read the projection with `doc.session.preview()` and submit with `doc.apply()`. Both routes call `prepareBatch`. A stale error disappears when the underlying inventory is repaired.

`BatchEffectProps` distinguishes the proposed operation from the destination of a completed addition. `BatchFeedback` holds either a rejected submission or the result tied to a revision. A preview describes the next operation. Its count is the number of unique selected fields, even when adding zero. After a successful addition, `BulkEditor` keeps the accepted totals with the resulting revision and clears the amount. Changing the draft, target or proposal invalidates that message. Switching languages only reformats it. Never recalculate a past result against the updated inventory. Test a legal increment that would overflow if repeated.

### Add an import format or a download method

Select a matching reader and writer at import time. Give the format its own binary fixtures and expected bytes. Keep layout offsets out of the editing session. If a second delivery method is needed, separate file transfer from acknowledgement. Only the user can confirm receipt of a browser download.

### Add a language or message

English in `src/i18n/en.ts` defines the shape of `Dictionary`. Keep error codes and item IDs in application state. Resolve their captions from `Locale` during rendering. Use `numbers()` with named placeholders to let translators change word order and numeric grouping. Editable values retain their original text.

To add a language, follow [the Spanish catalog](../src/i18n/es.ts). Supply a native name, a BCP 47 language tag and a complete catalog checked with `satisfies Dictionary`. Include the page title, description, guide text and image description. Register it in `src/i18n/locale.ts` under the same tag and add the tag to `codes` in `scripts/site.mjs`. The generator imports catalogs directly to avoid loading Preact during deployment. The header and `Language` type derive their codes from the registry. The native language menu displays each catalog's `languageName`. Keep the option value stable because it also identifies the language in links and browser tests.

Review each localized item name against the corresponding byte offset in `tests/fixtures/inventoryContract.ts`. Add the expected labels to that independent table. Cover numeric grouping, allowed unchanged labels and the DOS filename guidance in the catalog and interface tests. Check a narrow layout and switch languages with a pending edit, an invalid value and a prepared download. Type checking catches missing keys. The tests also compare placeholder counts, visible messages and accessible labels.

Update the help history in each catalog and the version list in `src/ui/Header.tsx` together. Keep the standalone `docs/changelog.html`, the quick starts, the [language links](../README.md#choose-a-language) and the release notes in sync. Verify that the new language has an editor, a guide, alternate links and entries in the generated sitemap.

### Build the public site

`npm run build` produces two deliverables. The standalone file contains the entire application, including all eight language catalogs, and opens in English. The GitHub Pages site in `dist/site` adds a separate editor address and a static guide for each language. English uses the root and `guide/`. For example, Spanish uses `es/` and `es/guide/`. Paths are relative to the project root, which lives under `/settlers2-savegame-editor/` on GitHub Pages. Keep the base URL and directory mapping in [publication.ts](../src/i18n/publication.ts).

[The site generator](../scripts/site.mjs) runs on Node.js 24 without installing packages. It reads `dist/Settlers-II-Gold-editor.html` and writes the hosted files separately. Run `node scripts/site.mjs` to regenerate the site from an existing standalone build. Rebuild the editor first after changing any application code or translated text.

Each of the 16 pages has a localized title and description, a canonical URL, Open Graph metadata and JSON-LD. The editor uses `SoftwareApplication` with the current release and download address. A guide uses `WebPage`. The `hreflang` links point to translations of the same kind of page, so a guide links to other guides and an editor links to other editors. English is the `x-default` alternate for each group. Keep the addresses in `sitemap.xml` consistent with the canonical links. The guide and the initial editor text are readable without JavaScript. Editing a save requires JavaScript. [The entry point](../src/main.tsx) replaces the initial text with the interactive editor.

On a hosted editor page, [page.ts](../src/i18n/page.ts) reads the generated `data-language` marker. Switching languages updates the tab title, document language and metadata. The editor calls `history.replaceState` to change the address without navigating. The same document stays open, so the active save and undo history survive. The editor never puts save data in the address. Opening it in a new tab starts a fresh session. Section shortcuts can create same-document history entries. The app captures the project directory on mount. When Back or Forward restores one of those entries, it restores the language from that address and keeps the loaded document and undo stack. The standalone file and development server have no marker. Changing languages there leaves the address alone.

To refresh screenshots, build first and install the Playwright browsers. Run `node scripts/screenshots.mjs`, inspect the files in `docs/images` and run `npm run build` again. The script uses the built-in example and the native language picker. It captures the landing page and the edited example in each language. English PNGs double as README illustrations. The other guides use language-specific JPEGs. Keep personal saves out of published images. Check the generated output with `npx playwright test tests/e2e/publication.spec.ts`.

### Deploy a published release

Run [Publish Pages](../.github/workflows/pages.yml) on `main` with a published release tag. The workflow downloads the named HTML asset, checks out the generator and supporting files from that same tag, then generates and deploys the site. It does not rebuild the editor from the current branch. A rollback to a release before 1.2.0 serves that release's standalone HTML at the root if the tag predates the generator. See the [release steps](../README.md#publish-a-release-and-update-github-pages).

For optional Google Search Console verification, set the Actions repository variable `GOOGLE_SITE_VERIFICATION` to the verification token from the HTML tag's `content` attribute. The token will be public in the deployed markup. Run the workflow again and check the home page source before requesting verification. The [sitemap](https://hylmarj.github.io/settlers2-savegame-editor/sitemap.xml) lists the published pages. Inclusion in search results is up to each search engine.

### Change the map or icons

`src/map` projects world coordinates into the SVG view, draws routes and positions building labels. Changes to scale, colors or label placement belong there. Preserve the selected storage ID when the viewport changes. Inventory art in `src/icons` uses original SVG drawings cached by item ID. Keep text in the adjacent translated label.

## Checking a contribution

- Use `npm test -- tests/unit/core` for a focused Jest run. Substitute the corresponding directory for other changes. Group related inputs with `it.each` and share setup in test helpers. Keep real saves and game assets out of the repository.
- Run `npm run test:e2e` to rebuild and exercise the packaged editor. Reuse the page objects and fixtures under `tests/e2e/support`. Every scenario runs on all five profiles. For a shorter local run on a current build, use `npm run e2e -- --grep @smoke`.
- Document public and private behavior in English, including parameter meanings, return values, failures and examples where useful. The checker verifies summaries, parameter names, return descriptions, direct throws and interface properties. Review accuracy and examples by hand. Run `npm run docs` and inspect `docs/api/index.html`.
- Run `npm run check` before submitting. GitHub Actions uses the same command. It refreshes coverage before the [change risk check](risk.md) and builds before browser tests.

The source stays modular during development. Vite bundles the production code and styles into a single page. `scripts/standalone.mjs` checks for external scripts and stylesheets, adds the offline content policy, includes the [editor license](../LICENSE) and [Preact notice](notices/Preact.txt) and writes `dist/Settlers-II-Gold-editor.html`. Edit the source and rebuild to change that file.

## Selection identity and responsive layouts

The file chooser captures sizes and modification times for each selection. It keeps the original handles for the eventual read. A language change reformats dates using the captured values. Grouping by the displayed time also covers different millisecond values that users cannot distinguish.

The inventory group menu reserves space for the longest label and the native arrow. The review grid reserves the intrinsic height of its controls. The retry button places its badge below the label, and the receipt occupies a separate track. When changing these rules, check 941 CSS pixels at the two-column breakpoint and 1152 by 744 with a receipt, a large army increase and edits to an opponent. Check the actual rectangles as well as which element receives a pointer hit.

## Tooling decisions

TypeScript checks both the application and its tests. Jest with ts-jest runs the codec and editing layer in Node.js. The component suite uses jsdom. Playwright independently loads built HTML and compares downloaded files with expected bytes. Application code and the test harness share no mutable save or browser state. Preact is the only runtime package. Classes encapsulate the binary reader, verified record index, editing history and open document. Views compose these objects and keep translations out of the byte format.

Two npm overrides pin the development tools to patched glob and minimatch releases. Keep the lockfile in sync. TypeDoc uses the TypeScript compiler's explicit module list through its converter API. This avoids separate file discovery and gives the documentation checker the same modules as the compiler. When upgrading, run a clean installation, coverage and documentation generation together. Revisit the overrides when the upstream requirements change.
