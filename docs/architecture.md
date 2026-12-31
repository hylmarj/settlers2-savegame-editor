# Contributing to the editor

Open the folder containing `package.json` in VS Code. Run **Tasks: Run Task** and choose **Install and start editor** the first time. Use **Start editor** on later runs. The Vite server runs until you stop the task. Run **Install Playwright browsers** once before **Run all checks** and again after upgrading Playwright.

## How a save moves through the editor

1. **Open.** `src/ui/App.tsx` creates one `OpenController`. File picks and drops both use `src/files` to identify a slot and read its bytes. Each request owns a distinct loading state. A late read cannot replace a newer file, a cancelled request or the demo. Only a successful import exposes a document. When a new list of slots appears, [Landing](../src/ui/Landing.tsx) focuses the first available choice once. Re-rendering the list in another language preserves the current focus.
2. **Decode.** `openSave` selects an implementation of `EditableSave` from the signature. `SaveGame` reads the network and fixed tables once. `StorageIndex` and `readGoldMilitary` resolve separate records against those shared tables. `RttrSave` binds the container to its snapshot, object graph and two independent ownership checks. Both expose an immutable `World`. Only the format implementation knows the binary addresses.
3. **Select.** `src/app/EditorDocument.ts` combines a `BuildingIndex` for navigation and an `EditSession` for all players. Construct it with `EditorDocument.fromGame(game, sourceName)`. Its world comes from that game alone. A storage slot identifies a building. The player and building type alone cannot distinguish multiple headquarters. `BuildingIndex.title` numbers them per owner and keeps a single headquarters unnumbered. The document remembers the last storage selection per player and a separate military selection and filter set. The example in `src/app/Demo.ts` uses `EditorDocument.demo(world)` without a backing save.
4. **Edit.** `src/domain` keeps raw input, including unfinished values. A storage edit normally replaces one inventory draft. Restoring a column in Find stock can replace several drafts in a single undo step. A military edit replaces a post revision in `PostLedger`. Typing in the same field forms one undo step until committed. Switching buildings commits the current gesture. Changing language keeps the document and its history alive.
5. **Export.** `EditSession.changes()` validates all storage edits. `session.military.changes` gives the distinct post changes. The active codec rechecks the combined request and applies it to a fresh copy. DOS stages fixed-width inventory words, military records, cancellations and owner deltas in one `DosEdits` transaction. It compares every exported byte with the plan and verifies the reopened records. RttR can resize the soldier and event lists, so it reopens the encoded file and compares the decompressed bytes with the planned result. Only then can `src/files/transfer.ts` offer a local download. The browser controls where the file ends up.
6. **Confirm.** `EditorDocument.prepareDownload()` records a pending fingerprint if the dispatched edits are still current and have no matching receipt. `confirmSaved()` records the user's acknowledgement. A failed or cancelled browser transfer can be silent. Closing or replacing an unconfirmed, dirty document still requires permission to discard it.

[ExportPanel](../src/ui/ExportPanel.tsx) keeps the backup checkbox separate from the result of a download. `BackupNotice` only renders the source backup choice and target filename, or the explanation for the demo. A receipt belongs to a verified revision. A dispatch error belongs to one attempt. Repeating a confirmed download can fail while the earlier receipt remains valid. The panel shows only the error in this case. Clearing the receipt would trigger an unnecessary discard prompt. A successful retry of the same revision clears the error without asking the user to confirm the same bytes again.

### Format boundaries

A codec owns the original byte snapshot for the life of a document. The shared session addresses a change by stable storage ID and key. A DOS inventory ID is its table slot. An RttR inventory ID is the object ID, independent of the order in which the map introduces the building. Neither is the marker number.

`ItemId` remains the original DOS catalog. `StockKey` is its union with the optional RttR keys. An unavailable item has no property. The batch selector, field list and review use the same set of keys. [The RttR layout](../src/rttr/layout.ts) assigns numeric positions separately for goods and jobs. An inactive add-on leaves its rows in place. The order of the field lists in the UI can change without moving any bytes. Add each new row independently to the [reference table in the tests](../tests/unit/rttrWireOrder.test.ts). A round trip through two routines that share the same wrong table can pass.

See [the RttR format notes](rttr-format.md) before extending a version gate. New revisions need real engine round trips. A new game only needs another implementation of the small codec interface, a dispatch rule, filename policy and presentation metadata. Keep decoding out of the controller and rendering out of the binary reader.

### Find one item across stores

[StockFinder](../src/ui/StockFinder.tsx) starts with the selected player's stores and offers the union of their stock keys. A building without that key contributes no row. A supported key with zero stock still has a row. **Hide unchanged zeros** compares the current and imported quantities, so an edit from 17 to 0 remains visible. Keep unfinished or invalid input visible too. The finder owns the zero filter because the result rows unmount when a query has no matches. Show a total only when every displayed row has a valid value. Export still validates every draft, even those outside the filter.

[Stock search](../src/app/stockSearch.ts) matches the [edition-specific names](../src/i18n/inventoryLabels.ts) and [exact aliases](../src/i18n/stockAliases.ts) against those keys. Fold accents, apostrophes and case identically for the query and the indexed labels. Partial names in other languages are a fallback when the active language and English have no match. A translation change keeps the selected key and the language used to rank the current query. Never use a translated label or a row index as an inventory address.

[StockRow](../src/ui/StockRow.tsx) binds each input to a building ID and stock key. On Escape, restore the input value and its draft before selecting the text. A later assignment of a different DOM value would collapse the selection. When the unchanged-zero filter will remove the row, move focus to the search field and select the query before the row unmounts. The finder uses the same visibility rule for both decisions. Test the next keystrokes with the keyboard. A call to `fill` replaces everything even if the selection is lost. `EditorDocument.editRow`, `increment` and `restoreRows` check the active view and owner before editing. A row edit leaves the map selection alone. Quick additions use the existing single-item path through `EditSession.apply`. The available count changes by the edit delta. Subtracting the minimum instead would incorrectly treat protected but available soldiers as reserved.

`EditSession.resetItem` deduplicates the displayed IDs and prepares every replacement before publishing any draft. It records only the affected inventories in one undo entry. Other columns remain intact. Use [revealStock](../src/ui/stockFields.ts) to open the corresponding input from a search result or the review. It checks the destination again after the new fields mount.

### Military buildings

A [military building](../src/model/MilitaryBuilding.ts) represents a finished post at a map coordinate. Use its own ID for military actions. In Gold the ID is a structure index, which can equal the inventory ID of an unrelated warehouse. Keep the two address spaces separate in the history, review, export and download fingerprint. The position in a filtered list must never become an edit address.

- [EditorDocument](../src/app/EditorDocument.ts) owns the view, filters and both selections. [PostFilters](../src/app/PostFilters.ts) applies every selected condition to a post's current values. **Coin deliveries off** checks coin policy independently of armor deliveries. [PostOverview](../src/ui/PostOverview.tsx) uses the same result for the map and list. An edit that moves a building out of the results leaves the detail panel on that building. Otherwise, a second click could change its neighbor.
- [PostLedger](../src/domain/PostLedger.ts) keeps originals and edited revisions by ID. Its command list contains only changed fields, in original post order. [EditSession](../src/domain/EditSession.ts) records the previous revision alongside inventory actions in one undo stack. A restored post disappears from the command list.
- [Post rules](../src/domain/postRules.ts) calculate vacancies, coin limits and spare armor limits after outstanding claims. Unknown counts stay distinct from zero. The decoder grants permission separately for each operation. UI controls honor these permissions, and a writer independently validates the caller's request.
- [MilitaryImport](../src/model/MilitaryImport.ts) carries the verified list and any import warning. A filter can hide every verified post without changing the warning. Keep the storage rejection count separate. [Post lock messages](../src/ui/postLocks.ts) explain permissions supplied by the decoder and never grant new ones.
- [Gold](gold-military.md) validates resident counts and flag ownership independently of a possibly stale structure owner. [GoldMilitaryPatch](../src/core/GoldMilitaryPatch.ts) rechecks each request against the imported state. [GoldCoinOrders](../src/core/GoldCoinOrders.ts) distinguishes cancellable requests from active shipments. [GoldBalances](../src/core/GoldBalances.ts) combines all military deltas by owner before matching the DOS accounting rules. A storage record exposes 61 quantities. A separate 36-word check still identifies deleted records even when their worker slots contain stale quantities.
- [RttR](rttr-military.md) resolves references after traversing the object graph. [MilitaryPatch](../src/rttr/MilitaryPatch.ts) plans soldier definitions and player deltas. [MilitaryEvents](../src/rttr/MilitaryEvents.ts) handles coin and armor orders, promotion and equipment timers. [StockPatch](../src/rttr/StockPatch.ts) combines inventory and military deltas by owner and counter before checking arithmetic. [SnapshotEdits](../src/rttr/SnapshotEdits.ts) applies variable-length replacements at original offsets after that fixed-width pass.

### Confirming a garrison edit

A native select can emit a change on each arrow key press. [RosterEditor](../src/ui/RosterEditor.tsx) keeps one [rank choice](../src/ui/RankChoice.ts) locally. The displayed slot refers to the current sorted counts. Rebuilding the counts on selection would move the soldier while the player was still choosing a rank. Only an explicit add, change or remove action calls `EditorDocument.editPost`. Cancel returns focus to the same selector without entering history.

Describe the original and new ranks from the pending choice and the confirmed receipt. Looking up the old position after sorting can identify a different soldier. After confirmation, move focus in a layout effect once the new rows exist. A remaining vacancy keeps the recruitment selector available. When the last vacancy fills, focus follows the confirmed rank. Removal targets the nearest remaining slot. Equipped soldiers remain visible and protected. Exercise the [keyboard scenarios](../tests/e2e/roster.spec.ts) with Tab, arrows and Enter. Selecting a final value directly misses intermediate native change events.

[Post receipts](../src/ui/postReceipt.ts) capture the identities of both the military and storage change arrays. Check them again when activating a confirmation or local undo shortcut. An intervening command can invalidate a pending slot or make a different action the newest history entry. A language change alone leaves the revision intact. After applying a batch, focus moves to Undo. After undoing it, focus returns to the disclosure. Both buttons ignore repeated Enter events so a held key cannot fire a second command.

### Applying changes to several posts

[PostBatch](../src/ui/PostBatch.tsx) requires a player filter, a named player or an explicit choice of all matching players. `EditorDocument.previewPosts` intersects that scope with the visible map. [preparePostBatch](../src/domain/preparePostBatch.ts) computes absolute targets, validates each with `revisePost` and separates protected, unchanged and changed posts. Conversions never remove an equipped soldier or silently lower a protected rank. Filling a post can stop at its rank limit.

Each [preview row](../src/domain/PostBatchRow.ts) pairs a stable post ID with its number on the filtered map before narrowing the batch to one owner. The [row labels](../src/ui/postBatchLabels.ts) explain limits and outstanding orders using the relevant command. A restricted row has no predicted value. For a rank conversion, `postMeasure` selects the count of soldiers at the target rank. The total headcount would hide the effect of the conversion.

The document binds each preview to its validated targets in a weak map. A filter change or edit invalidates old proposals. `applyPosts` accepts only a current preview belonging to this document. `EditSession.updatePosts` validates the complete set before publishing any change and records all previous revisions in one undo entry. On success, the form closes and moves focus to **Undo this batch**. This shortcut uses the same revision check as the individual soldier controls. Owner balances and object limits are checked again during export, including pending warehouse changes.

To add a command, extend [PostOperation](../src/domain/PostOperation.ts), supply a planner and select the correct unit for the preview. Exercise permissions, a full building, an unchanged target, filters and undo. Add the action to the eight catalogs and the disclosure. The [matrix](../tests/matrix/postBatches.ts) checks rank targets using an independent calculation.

For example, after a caller selects a verified RttR post, a delivery toggle can travel alongside pending storage changes. In the UI, use the document methods so that observers receive the update.

```ts
const session = new EditSession(game.world.buildings, game.world.military);
const post = session.military.posts.find((entry) => entry.editableDelivery);
if (post) {
  session.updatePost(post.id, { acceptsCoins: !post.acceptsCoins });
  const copy = game.export(session.changes(), session.military.changes);
}
```

### Rules for extending the editor

- Keep the original filename separate from the suggested download name. Gold needs a canonical DOS slot such as `TRANS900.DAT`. RttR suggests a separate copy such as `Island-edited.sav` for `Island.sav`.
- Use `OwnedPoint` for ownership and map coordinates. A building and its entrance flag lie on different tiles. Their shared fields do not make a building a flag.
- Call document methods from the workspace. Its `SessionView` exposes only queries to TypeScript callers. It is a compile-time boundary. The runtime object still implements the editing commands. Each command finishes its state changes before notifying observers through `ChangeSignal`. The open coordinator publishes screen transitions separately. A keystroke leaves the file picker and page header alone.
- Keep a distinct input element for each inventory. Even when two fields display the same number, the browser may still remember a previous edit. `Workspace` changes the inventory key on selection. The document owns the independent, cross-building Undo button.
- Cache per-inventory summaries by immutable revision. Each draft owns a stable `entries` array, even if it is empty. Sharing an empty array across buildings would let `summarizeStock` reuse the wrong building's counts. A cached fingerprint describes a specific set of edits. Read it again after changing a draft. Undo can return to a confirmed set. Unconfirmed downloads expire on the next change of contents.
- Keep all change groups accessible. Above one full inventory of edits, only the selected and invalid groups expand automatically. A manual toggle takes precedence. Selection and validation still operate on the full session, including collapsed groups.

### Keep the current selection in view

The map and directory each own a scrollable viewport. `observeViewport` follows a visible selection across container resizes. It suspends realignment when the player deliberately scrolls the selection out of view. Browsers without `ResizeObserver` use the window resize event. Unmounting the view removes the subscriptions.

A language switch can change row heights without resizing the list itself. For example, the fifth building in the demo could end up below the visible area when switching from English to Ukrainian at 1348 by 926 CSS pixels. `App` sets `lang` directly on `main` during the render so the browser applies `:lang()` rules before `Overview` measures the selected row in its layout effect. Updating only `document.documentElement.lang` in the parent effect is too late. Keep the dictionary in the dependency list in `Overview` so it measures again after each switch. Adjust only the list's scroll position. Moving the whole page would also move the active inventory.

The [language regression test](../tests/e2e/interface.spec.ts) selects marker 5 by its displayed number and checks that the full selected row stays inside the directory as the language changes. A visibility assertion alone misses a row clipped by its parent. The same test measures each word on the Undo button because a translation may wrap at a space but must not break in the middle of a word.

Both storage toolbars include a **Civilian workers** link to `#workers`. Keep the link and target together when changing the inventory sections. Exercise the longest translated toolbar at 320 CSS pixels and at the 941-pixel switch to two columns.

The Changes shortcut targets a stationary wrapper around the sticky review panel. At the end of the page, the panel can slide behind the building toolbar. A link to that moving target could leave the top of the player warning obscured in Firefox. The wrapper spans the full inventory column so fragment navigation can bring the panel back under the toolbar.

The [alignment checks](../tests/e2e/control-alignment.spec.ts) compare the centers of the rendered numbers in the review, including a wider total. In the military toolbar, compare the actual controls below the labels. If the translations need a separate line, let the buttons wrap together.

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

`summarizeStock` provides the original and current soldier counts for one building. `armyChange` sums their differences over the buildings returned by `BuildingIndex.forOwner` and adds any new Gold HQ defenders. The field, review and byte plan all use [reserveIncrease](../src/domain/reserveIncrease.ts). It derives each shortfall from the imported reserve and the final free count. Undo, reset and editing the same rank twice cannot accumulate extra defenders. The Gold writer resolves the HQ structure from the verified inventory link. A caller cannot supply a reserve address or a new quota. For each player, `armyRows` adds the change in resident counts at edited posts. A promotion changes ranks but leaves the head count unchanged. An unfinished rank makes only that owner's delta unknown. Quantities in other categories do not affect the calculation. Reductions offset increases, so a transfer between buildings cancels out except for newly supplied defenders.

A building triggers a warning only when its new total exceeds both 1,000 and its original total. A player triggers a warning only when the combined net increase across that player's inventories and garrisons exceeds 1,000. For example, two increases of 600 in empty warehouses trigger only the player warning. Neither changes export validation. [armyRows](../src/app/armyRows.ts) evaluates each affected player once per render. It passes the same warning flag to the heading and the player breakdown. Only the breakdown scrolls with the change list. The download button uses `aria-describedby` to reference the warning in the heading whenever it appears. The same text appears inside the button because the heading can scroll behind the toolbar even on a desktop. [The stylesheet](../src/styles/army.css) reserves the full content height for wrapped labels. On a retry it drops the decorative arrow to fit the longer verb alongside the warning. The second copy uses `aria-hidden` so it neither changes the accessible name nor repeats the description. This also works without the CSS relational selector `:has()`. A short laptop has a different constraint. Between 741 and 800 CSS pixels in height, the sticky panel uses a smaller vertical gap so the wrapped receipt and the warning fit together. Check the panel after the file is requested and before the user confirms receipt. An automatic scroll to the button can hide a clipped edge.

### Which number identifies a building?

Use `Building.id` for storage edits. In RttR it identifies the serialized object. In Gold it is the storage record number. Deleted records leave gaps. The building table has its own `buildingId`, and the map uses a one-based number assigned after sorting. In the synthetic fixture, the second map marker refers to storage record 3. Using its zero-based index in the sorted list would edit storage record 1, which belongs to another player.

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

For Gold, verify the field against the [DOS save format](savegame-format.md) first. Use an independent byte position in the synthetic fixture so a wrong offset in the reader and writer cannot pass a round trip unnoticed. Review the byte displacement and the labels in every language in `tests/fixtures/inventoryContract.ts` separately. Keep this table independent of the UI catalogs and production offsets. Add a case that proves the exported bytes change only at that position.

Add goods to the matching section in `src/model/sections.ts` and ranks to `src/model/items.ts`. Add the explicit displacement to `src/core/stockOffsets.ts`. Check the constants in `src/model/quantityLimits.ts`, the field selection in `src/model/limits.ts`, the bulk groups, all language catalogs and the artwork in `src/icons`. Display order can change independently of the binary layout. If another game version stores a field differently, identify that layout before accepting writes.

For RttR, check the [snapshot layout](rttr-format.md), the relevant production chain and the separate armor counters. Add new inventory keys in `src/model/extra.ts` as needed. Keep shared keys stable across editions even when the games use different names. For instance, `ham` identifies the butcher's output in both games. RttR calls it Meat in English. `inventoryLabels` resolves each edition separately for the field, its accessible name and its change summary.

### Select a building and identify the players in the review

[BuildingIndex](../src/app/BuildingIndex.ts) stores the sole human slot, if one exists. It reads the entire lobby before grouping buildings. Removing a free seat would shift every subsequent owner id. Counting only owners with buildings would treat a multiplayer save as single-player after someone lost their last warehouse.

[EditorDocument](../src/app/EditorDocument.ts) uses that slot once when opening an RttR file. It selects the first entry in the owner's group, which is already sorted with the headquarters first. If that group is empty or the owner is ambiguous, keep the first building in the existing order. Do not rearrange map markers or override a subsequent manual selection.

`Review` derives the set of affected owners from edited buildings, including invalid drafts. [ownerNotice](../src/ui/ownerNotice.ts) uses the complete RttR lobby, including people who no longer own a warehouse. A single human is unambiguous. In that case only edits to computer-controlled owners need a reminder. A computer can be an ally. With zero or multiple humans, or incomplete ownership data, show the affected players without assigning sides. Use the same slot numbers and names as the selector and let `Intl.ListFormat` join the labels in the current locale. Keep the Gold slot-zero convention separate.

Use `rttrItemOverrides` when a shared key needs different wording in the two games. The `rttr` catalog supplies the shared civilian names as well as add-on professions and goods. Gold exposes only the keys in `stockOffsets`. The [warehouse fixture](../tests/fixtures/rttrVocabulary.ts) pairs numeric rows with independently reviewed names in eight languages. Check the client's warehouse constants and translation catalog before changing this fixture. Never derive its expected strings from the editor dictionaries. A translated label must never select a binary row. The [stock message tests](../tests/unit/ui/stockMessages.test.ts) switch from Gold to RttR and back, checking the labels, review rows and exported bytes.

### Add a bulk operation

Extend `BulkMode` and `prepareBatch` in `src/domain`. Calculate all proposed values before publishing one new draft. Write tests for a rejected batch, an unchanged batch and undo after a successful batch. A failed operation must preserve both the current text and undo history. Read the projection with `doc.session.preview()` and submit with `doc.apply()`. Both routes call `prepareBatch`. A stale error disappears when the underlying inventory is repaired.

For a replacement, `InventoryDraft.batchMinimum` finds the highest reservation or armor requirement among selected items in the current building. A tie uses the lexicographically first stock key, independent of display order and locale. Check the bound before building the patch. The same calculation supplies the lower bound in the input hint. For an addition the smallest operand is zero. Adding to an invalid draft is a separate error. A bulk preview must name the selected category, including civilian professions. Check the exact minimum, one below it, and undo after a rejected operation in the [stock message tests](../tests/unit/ui/stockMessages.test.ts).

`BatchEffectProps` distinguishes the proposed operation from the destination of a completed addition. `BatchFeedback` holds either a rejected submission or the result tied to a revision. A preview describes the next operation. Its count is the number of unique selected fields, even when adding zero. After a successful addition, `BulkEditor` keeps the accepted totals with the resulting revision and clears the amount. Changing the draft, target or proposal invalidates that message. Switching languages only reformats it. Never recalculate a past result against the updated inventory. Test a legal increment that would overflow if repeated.

### Add an import format or a download method

Select a matching reader and writer at import time. Give the format its own binary fixtures and expected bytes. Keep layout offsets out of the editing session. If a second delivery method is needed, separate file transfer from acknowledgement. Only the user can confirm receipt of a browser download.

### Add a language or message

English in `src/i18n/en.ts` defines the shape of `Dictionary`. Keep error codes and item IDs in application state. Resolve their captions from `Locale` during rendering. Use `numbers()` with named placeholders to let translators change word order and numeric grouping. Editable values retain their original text.

1. Add the BCP 47 code to `languages` in [Language.ts](../src/i18n/Language.ts). This array defines the `Language` type and picker order. `scripts/site.mjs` imports it as `codes` and needs no separate registration.
2. Follow [the French catalog](../src/i18n/fr.ts). Provide the native name, locale, page metadata, help, image descriptions and a complete catalog checked with `satisfies Dictionary`. Import the catalog in [locale.ts](../src/i18n/locale.ts) and register it in `dictionaries`.
3. Translate the extra inventory labels and edition-specific product and rank names in [rttr.ts](../src/i18n/rttr.ts). Translate `finder`, `posts` and `postBatch` in the new language catalog, following [the English catalog](../src/i18n/en.ts). Add the [roster actions](../src/i18n/roster.ts) and [batch messages](../src/i18n/batch.ts). Add the illustrated example to [guide.ts](../src/i18n/guide.ts). The publisher reads the main catalogs and guide text directly with Node. Keep runtime UI dependencies out of those files.
4. Check the expected names independently in [the DOS inventory contract](../tests/fixtures/inventoryContract.ts) and [the RttR message tests](../tests/unit/ui/stockMessages.test.ts). Cover numeric grouping, placeholders, allowed unchanged labels and accessible names. Switch languages with a pending edit, an invalid value and a prepared download.
5. Update help history and `src/ui/Header.tsx` together. Add a localized `docs/quickstart-<code>.md` with the welcome, RttR harbor, military, Gold inventory and stock finder images. Update the [language links](../README.md#choose-a-language), `docs/changelog.html` and the release notes. Generate the images as described below, then check the new editor and guide addresses, alternate links and sitemap.

### Build the public site

`npm run build` produces two deliverables. The standalone file contains the entire application, including all eight language catalogs, and opens in English. The GitHub Pages site in `dist/site` adds a separate editor address and a static guide for each language. English uses the root and `guide/`. For example, Spanish uses `es/` and `es/guide/`. Paths are relative to the project root, which lives under `/settlers2-savegame-editor/` on GitHub Pages. Keep the base URL and directory mapping in [publication.ts](../src/i18n/publication.ts).

[The site generator](../scripts/site.mjs) runs on Node.js 24 without installing packages. It verifies `dist/Settlers-II-Gold-editor.html` against the version and SHA-256 recorded by `standalone.mjs` in `dist/standalone.json` before writing any hosted files. Keep this local receipt out of the release. Run `node scripts/site.mjs` to regenerate the site from an existing standalone build. Rebuild the editor first after changing any application code or translated text.

Each of the 16 pages has a localized title and description, a canonical URL, Open Graph metadata and JSON-LD. The editor uses `SoftwareApplication` with the current release and download address. A guide uses `WebPage`. The `hreflang` links point to translations of the same kind of page, so a guide links to other guides and an editor links to other editors. English is the `x-default` alternate for each group. Keep the addresses in `sitemap.xml` consistent with the canonical links. The guide and the initial editor text are readable without JavaScript. Editing a save requires JavaScript. [The entry point](../src/main.tsx) replaces the initial text with the interactive editor.

The visible offline download links in the application, static pages and guides always open [the latest release](https://github.com/hylmarj/settlers2-savegame-editor/releases/latest). Rolling back Pages alone leaves that destination unchanged. To retrieve an older build, open its tag under [Releases](https://github.com/hylmarj/settlers2-savegame-editor/releases). The JSON-LD `downloadUrl` identifies the specific asset described by `softwareVersion`. The deployment check also compares the file for that exact tag with the local build.

On a hosted editor page, [page.ts](../src/i18n/page.ts) reads the generated `data-language` marker. Switching languages updates the tab title, document language and metadata. The editor calls `history.replaceState` to change the address without navigating. The same document stays open, so the active save and undo history survive. The editor never puts save data in the address. Opening it in a new tab starts a fresh session. Section shortcuts can create same-document history entries. The app captures the project directory on mount. When Back or Forward restores one of those entries, it restores the language from that address and keeps the loaded document and undo stack. The standalone file and development server have no marker. Changing languages there leaves the address alone.

To refresh the guide images, run the following from the project root after `npm ci` and `npm run browsers`. Build the offline HTML separately first so a new language can be captured before the publisher tries to copy its images.

```sh
npx vite build
node scripts/standalone.mjs
node scripts/screenshots.mjs
npm run build
npm test -- --runTestsByPath tests/unit/guide.test.ts
npx playwright test tests/e2e/publication.spec.ts
```

[The capture script](../scripts/screenshots.mjs) uses the language picker, the built-in Gold example and synthetic RttR records for harbor and military views. It reuses the edited Gold headquarters in Find stock and checks all three board counts, including the empty warehouse. It verifies the displayed labels before recording image digests in `docs/images/captures.json`. Inspect all five screenshots per language and commit the images and manifest together. English PNGs also illustrate the README. Other languages use JPEGs. Keep personal saves out of published images.

[Jest](../tests/unit/guide.test.ts) checks the Markdown links and image bytes. [Playwright](../tests/e2e/publication.spec.ts) checks the resolved URLs, descriptions, widths and hashes served by the site. This catches both an incorrect link and a different translation saved under the correct filename.

### Deploy a published release

Run [Publish Pages](../.github/workflows/pages.yml) on `main` with a published release tag. The first checkout reads [the guard](../scripts/pages-guard.mjs) from the dispatch commit on `main` so older releases cannot select an older policy. It resolves a release tag to a commit and queries `check.yml` for `push` runs on `main` at that exact SHA. The highest run number must have finished successfully. A newer incomplete or unsuccessful run blocks an older success. Missing history, inconsistent metadata or an API error stops packaging. The guard accepts up to eight levels of annotated tags and a complete result of up to 100 matching runs.

After the check, the workflow downloads the release HTML outside the checkout and builds the exact verified SHA with the locked dependencies. [The asset guard](../scripts/release-asset.mjs) from the dispatch commit checks the tag against `package.json` and compares the SHA-256 of both HTML files before the generator runs. This works even for releases that predate the local receipt. The generator always uses the matching fresh build. Never take the expected digest from a second release attachment. A rollback requires the successful push record and reproducible dependencies for that tag. A rollback to a release before 1.2.0 serves that release's standalone HTML at the root if the tag predates the generator. See the [release steps](../README.md#publish-a-release-and-update-github-pages).

For optional Google Search Console verification, set the Actions repository variable `GOOGLE_SITE_VERIFICATION` to the verification token from the HTML tag's `content` attribute. The token will be public in the deployed markup. Run the workflow again and check the home page source before requesting verification. The [sitemap](https://hylmarj.github.io/settlers2-savegame-editor/sitemap.xml) lists the published pages. Inclusion in search results is up to each search engine.

### Change the map or icons

`src/map` projects world coordinates into the SVG view, draws routes and positions building labels. Changes to scale, colors or label placement belong there. Preserve the selection in each view when the viewport changes. A filter can change the set of visible military positions without changing the saved file. Inventory art in `src/icons` uses original SVG drawings cached by item ID. Keep text in the adjacent translated label.

## Checking a contribution

- Use `npm test -- tests/unit/core` for a focused Jest run. Substitute the corresponding directory for other changes. Group related inputs with `it.each` and share setup in test helpers. Keep real saves and game assets out of the repository.
- Run `npm run test:e2e` to rebuild and exercise the packaged editor. Reuse the page objects and fixtures under `tests/e2e/support`. Every scenario runs on all five profiles. For a shorter local run on a current build, use `npm run e2e -- --grep @smoke`. To focus on military interactions, run `npx playwright test -g "@military" --workers=1`.
- Document public and private behavior in English, including parameter meanings, return values, failures and examples where useful. The checker verifies summaries, parameter names, return descriptions, direct throws and interface properties. Review accuracy and examples by hand. Run `npm run docs` and inspect `docs/api/index.html`.
- Run `npm run check` before submitting. GitHub Actions uses the same command. It refreshes coverage before the [change risk check](risk.md) and builds before browser tests.

The source stays modular during development. Vite bundles the production code and styles into a single page. `scripts/standalone.mjs` checks for external scripts and stylesheets, adds the offline content policy, includes the [editor license](../LICENSE), [Preact notice](notices/Preact.txt) and [bzip2 license](../third-party/bzip2/LICENSE) and writes `dist/Settlers-II-Gold-editor.html`. Edit the source and rebuild to change that file.

## Selection identity and responsive layouts

The file chooser captures sizes and modification times for each selection. It keeps the original handles for the eventual read. A language change reformats dates using the captured values. Grouping by the displayed time also covers different millisecond values that users cannot distinguish.

The inventory group menu reserves space for the longest label and the native arrow. The review grid reserves the intrinsic height of its controls. The retry button places its badge below the label, and the receipt occupies a separate track. When changing these rules, check 320 CSS pixels with the narrow toolbar, 941 CSS pixels at the two-column breakpoint and 1152 by 744 with a receipt, a large army increase and edits to an opponent. Check the actual rectangles as well as which element receives a pointer hit.

## Tooling decisions

TypeScript checks both the application and its tests. Jest with ts-jest runs the codec and editing layer in Node.js. The component suite uses jsdom. Playwright independently loads built HTML and compares downloaded files with expected bytes. Application code and the test harness share no mutable save or browser state. Preact is the only runtime package. Classes encapsulate the binary reader, verified record index, editing history and open document. Views compose these objects and keep translations out of the byte format.

Two npm overrides pin the development tools to patched glob and minimatch releases. Keep the lockfile in sync. TypeDoc uses the TypeScript compiler's explicit module list through its converter API. This avoids separate file discovery and gives the documentation checker the same modules as the compiler. When upgrading, run a clean installation, coverage and documentation generation together. Revisit the overrides when the upstream requirements change.
