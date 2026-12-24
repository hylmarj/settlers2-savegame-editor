# Audit follow-up

The original regression package found defects in a build with complete measured line coverage. This page ties the fixes to user-visible results. The [verification notes](verification.md) describe the checks that still require a game installation or physical device.

## Version 2.0.3

| Finding in 2.0.2 | Change | Regression checks |
| --- | --- | --- |
| The WebKit reservation scenario could exceed 60 seconds under load | Split the two rejection checks from correction and undo. The second test still corrects a rejected value in the same form. | [Reserved stock](../tests/e2e/rttr.spec.ts) checks all 31 goods, the error and undo state without retries or a longer timeout. |
| Helper names in three guides differed from the fields | Align Russian, Polish and French with the inventory. | [Guide terms](../tests/unit/guide.test.ts) checks independent references in all eight languages. |
| A player can lose all storage buildings | Explain why another player's building can be selected and ask the player to check the owner. | [Help](../tests/e2e/interface.spec.ts), [published guides](../tests/e2e/publication.spec.ts) and Markdown checks cover all languages. |
| A Pages rollback can leave the offline release ahead of the website | Keep the latest release as the public download target by design. Versioned metadata and release checks stay tied to the build. | [Download links](../tests/e2e/publication.spec.ts) cover both static and interactive pages. |

## Version 2.0.2

| Finding in 2.0.1 | Change | Regression checks |
| --- | --- | --- |
| Some RttR ranks inherited misleading Gold names | Review all warehouse rows across the eight locales. Keep Gold and the wire order unchanged. | [Independent names and physical rows](../tests/unit/rttrVocabulary.test.ts), [role labels and exported bytes](../tests/unit/ui/stockMessages.test.ts) |
| The first computer could be selected instead of the sole human | Use the same lobby information for initial selection and owner notices. Prefer the human headquarters, with a fallback for lost buildings. | [Document cases](../tests/unit/app/EditorDocument.test.ts) |
| An older release file could receive newer site metadata | Check the local receipt before generating a site. In Pages compare the release attachment with a clean build of the verified commit. | [SHA-256 and version checks](../scripts/release-asset.test.mjs) |
| A long WebKit review scenario timed out once under load | Separate the two-building case from multilingual undo. Use uncompressed fixtures without optional inventory groups in focused checks. The history dialog checks also run independently per language after a shared timeout in Chromium. | [RttR browser cases](../tests/e2e/rttr.spec.ts) |

## Version 2.0.1

| Finding in 2.0.0 | Change | Regression checks |
| --- | --- | --- |
| A computer in the first slot was treated as the human | Read lobby roles, keep empty slots and name edited owners without assuming teams. Gold retains its existing convention. | [Lobby cases](../tests/unit/ui/ownerNotice.test.ts) and [browser checks](../tests/e2e/rttr.spec.ts) |
| The Czech names of two ranks followed Gold in both games | Override the RttR labels for rows 22 and 24 without moving either row. | [Switch editions and verify the exported bytes](../tests/unit/ui/stockMessages.test.ts) |
| A replacement reported the first blocked item | Find the largest floor among selected items before applying any changes. | [Batch validation](../tests/unit/domain/bulk.test.ts) and [browser checks](../tests/e2e/rttr.spec.ts) |
| Pages could publish while the main check was running | Require the latest push run for the release commit on main to have succeeded. | [Tag resolution and workflow results](../scripts/pages-guard.test.mjs) |

## Review of the 2.0.0 release candidate

| Finding | Change | Regression checks |
| --- | --- | --- |
| The English label Ham could refer to the wrong product across editions | Resolve names per edition. RttR keeps Meat at row 32 and Ham at row 33. | [Fields, accessible names, review and exported bytes after switching games](../tests/unit/ui/stockMessages.test.ts) |
| The range started at zero even when some stock was reserved | Show the actual minimum. Identify the item that blocks a bulk replacement and account for armor when explaining rank limits. | [Boundary values and undo](../tests/unit/ui/stockMessages.test.ts) |
| Bulk previews described workers as goods | Use profession counts for both set and add. Link directly to civilian workers from the RttR toolbar. | [Translated previews](../tests/unit/ui/stockMessages.test.ts) |
| A menu reorder could move a serialized field | Assign explicit goods and job indices and keep separate membership lists for wine and leather. | [Independent row values, add-on combinations, harbor queues and armored ranks](../tests/unit/rttrWireOrder.test.ts) |
| A wrong-language screenshot could pass a width check | Show welcome, Gold and RttR screenshots in every web and Markdown guide, including French. Check filenames and content against the capture manifest. | [Markdown links and local image bytes](../tests/unit/guide.test.ts), [rendered guides and served image bytes](../tests/e2e/publication.spec.ts) |

The reported layout failures occurred at 320 and 941 CSS pixels across all five Playwright profiles. The [layout scenarios](../tests/e2e/interface.spec.ts) run on both screens. See the [focused commands](../README.md#other-focused-checks) and [verification notes](verification.md) for the scope of local testing.

## Audit of 1.1.2

| Finding | Behavior in 1.1.3 | Regression checks |
| --- | --- | --- |
| D1. A failed retry showed an earlier success | The error takes precedence on screen. The previous receipt still protects the same revision. Editing the contents requires a new receipt. | [Receipt lifetime](../tests/unit/ui/ConfirmedRetry.test.ts), [simulated browser failure and byte comparison](../tests/e2e/audit112-retry.spec.ts) |
| D2. The eighth player's warning could be hidden | One summary supplies a persistent advisory above the scrolling list and the detail for each affected player. It also describes the download button. The same text appears inside the button so scrolling the page cannot hide it. Exactly 1,000 does not trigger it. | [Two languages and both ends of a long review](../tests/e2e/audit112-warning.spec.ts), [multiple simultaneous warnings, invalid values and undo](../tests/unit/ui/ArmyChanges.test.ts) |
| D3. The same slot in another save was accepted | Match the building reference before any cache access. Read both counts from the session. Continue validating later identities when a rank is incomplete. | [Warm and cold caches, frozen stock and foreign buildings](../tests/unit/domain/SummaryOrigin.test.ts) |
| Focus clipped by the page, the directory or the player bar | Keep the focused row and bulk amount visible without activating a different building. | [Two scroll boundaries](../tests/e2e/directory-focus.spec.ts), [return to the bulk amount](../tests/e2e/bulk.spec.ts) |
| Missing accessible context | Include the number shown on a map marker. Describe the starting quantity even on a valid input. A validation error is read first. | [Bilingual accessible names and descriptions](../tests/e2e/interface.spec.ts), [quantity descriptions](../tests/unit/ui/editing.test.ts) |

Both download and army warnings use the existing document state. No browser download is considered successful just because a link was clicked. The failure test makes a single Blob URL allocation throw before dispatch. It does not simulate cancellation in a native save dialog.

For D2, the supplied patch mirrored a warning using a CSS selector. The integrated version shares the underlying result instead. This lets the download button reference the alert without depending on the scroll container's markup. The browser test checks the actual hit target at three points and the accessible description as well as the viewport intersection. At both sizes it also scrolls the whole page to the bottom. The heading can be covered there, so the warning must remain readable on the button without changing the accessible name. At 1,152 by 744 the test downloads a copy and checks both the warning and the confirmation button with the outer panel scrolled to its limit.

For D3, callers of the internal summary functions must pass an original building from the same document. See the [migration example](architecture.md#keep-the-imported-quantities-and-their-owner-together). File layout and editing limits are unchanged.

## Audit of 1.1.1

| Finding | Behavior in 1.1.2 | Regression checks |
| --- | --- | --- |
| C1. Unreadable native selectors | Dark text on a light surface keeps the player and building legible even when WebKit supplies its own light background. Both native menus are retained. | [Rendered contrast](../tests/e2e/audit111-contrast.spec.ts) samples screenshot pixels in English and Czech and checks the actual owner and building. |
| C2. Keyboard focus hidden by the toolbar | On focus, select the input and scroll only as far as necessary. The current text and undo history stay intact. | [Reverse navigation](../tests/e2e/audit111-keyboard.spec.ts) checks focus and the topmost element at the center of the input after each keypress. |
| Long tab sequence | A link after the zoom controls skips the map and directory and focuses the first rank of the selected inventory. | [Keyboard shortcut](../tests/e2e/skip-inventory.spec.ts) uses 200 buildings and checks both locales. |
| Growth spread across buildings | The review shows net changes per owner. Positive growth above 1,000 produces a nonblocking advisory. | [Split additions](../tests/e2e/army-changes.spec.ts), [per-player calculations](../tests/unit/domain/armyChange.test.ts), [review and translation](../tests/unit/ui/ArmyChanges.test.ts) |

An existing test checked that the correct option was selected. That assertion cannot detect white text painted on a light background. The new screenshot check measures a region that excludes the arrow and frame. A ratio below 4.5 fails on this fixture. This is a regression check for these populated fields, not a general accessibility certification.

### Two gaps in the earlier assertions

- [Export identity](../tests/unit/app/ExportIdentity.test.ts) moves a quantity between buildings, owners or fields. A new combination needs its own confirmation. Undo can restore the exact previously confirmed result. A late acknowledgement of a discarded copy cannot replace it.
- [Batch membership](../tests/unit/ui/BatchBoundaries.test.ts) sets one category at a time to 513 and compares the entire download with independent byte positions. The quantity changes both bytes of each selected word in the fixture.

In disposable copies, removing the storage ID from the fingerprint failed two identity cases. Exchanging beer and fishing rods between categories failed two batch cases. Both mutations had passed the 958 earlier tests with full measured coverage. The production fingerprint and category definitions were correct and are unchanged.

### Test support and component contracts

The four-digit scope test uses a shared large-review fixture and one locale-aware assertion for all three counters. The [offline folder test](../tests/e2e/audit111-folder.spec.ts) checks both picker completion and the contents of the intended slot. A visible row cannot hide a rejected operation. Native key input and byte comparisons remain separate checks.

`BatchFeedback` and `BatchEffectProps` are named types outside the view. The field documentation distinguishes selecting text from editing it. The draft example retains the returned revision and the history example shows an undo of an incomplete value.

## Audit of 1.1.0

| Finding | Behavior in 1.1.1 | Regression checks |
| --- | --- | --- |
| B1. Misleading addition result | A successful addition clears the operand. The receipt shows the building and actual totals. A rejected addition keeps the value for correction. Replacements stay repeatable. | [Preview and result](../tests/unit/ui/bulk.test.ts), [live form](../tests/e2e/bulk.spec.ts) |
| B2. Clipped confirmation | The change list yields vertical space to the receipt. The test measures the entire button before a click can scroll it into view, with an opponent warning at heights 744 and 768. | [Offline layout](../tests/e2e/audit110.spec.ts) |
| B3. Selection after rotation | At 400% zoom the selected harbor and its row remain visible after rotation or a container resize. Deliberately scrolling away suspends automatic alignment. | [Map and list after resize](../tests/e2e/audit110.spec.ts) |
| B4. Hidden error state | Collapsed groups with errors include Fix or Opravit in their accessible name. The first error shortcut selects the right owner, focuses the field and scrolls it into view. | [Group names](../tests/e2e/audit110.spec.ts), [keyboard focus and translation](../tests/e2e/interface.spec.ts) |
| B5. Thousands in counters | Compare each count separately using the active locale. Check 1,023 fields in 33 buildings across eight players. | [Scope assertion](../tests/e2e/support/EditorPage.ts), [large review](../tests/e2e/audit110.spec.ts) |

The old form recomputed a second addition immediately after applying the first. At headquarters with 47 logs, 155 boards and 14 stones, adding 15,000 to each changes the total from 216 to 45,216. The next increase would exceed a field limit. Only the first increase was requested. The form now shows its result until the target, draft or proposal changes. Adding zero validates the selection without rewriting leading zeros or using an undo step.

Two copies can share the same name, size and displayed modification time. The [file picker checks](../tests/e2e/opening.spec.ts) ensure that the ambiguous group is withheld and that the user can still open an unrelated slot. A folder test now waits for both picker completion and a visible slot. An eventual picker rejection fails the test even if a slot appeared earlier.

### Checks for failures that coverage alone missed

- [Road budget](../tests/unit/core/RoadBudget.test.ts) exercises the shared 65,536-point limit and a path that consumes the exact remainder. Replacing subtraction with addition in a disposable copy produced 515 roads instead of 513 and failed this test.
- [Review values](../tests/unit/ui/ReviewValues.test.ts) checks both sides of a change, invalid input and undo. Displaying the new value twice failed both language cases in a separate copy.
- [Synthetic layouts](../tests/unit/core/Corpus.test.ts) cover sparse tables, up to 200 inventories, collisions and inconsistent counts. Positions and values are derived independently of production record lookup. See the [format notes](savegame-format.md) for the all-65535 case.

### Documentation changes

Private field comments explain data ownership, including the pending and confirmed revisions. Binary reader accessors document propagated bounds errors. The subscription contract covers multiple transitions per import. The batch preview counts selected fields. Both catalogs must preserve the occurrence count of each placeholder. The download fixture checks backup consent only when needed, so retrying does not revoke consent.

## Audit of 1.0.0

### How the document acquired its responsibilities

The earlier public constructor accepted a world and an optional game independently. A caller could display inventories from one file and export to another. The old view also decided when a transfer counted as saved, told the document it had succeeded and requested a repaint. Correctness depended on each caller remembering all three responsibilities.

The current entry points construct either a document from a single game or an example from a world. The editing session exposes a query-only view to components. The document controls mutating commands and publishes completed changes. The UI can request a copy or record a user's confirmation. It has no operation for declaring that the browser wrote a file to disk.

A building and a flag both have a player and a position. A building's entrance is on a different tile. Both models now share `OwnedPoint`, so a new flag-specific field cannot accidentally become part of a building. The decoder owns the conversion between the two positions.

### Regression map

| Finding | Behavior in 1.1.0 | Where to test it |
| --- | --- | --- |
| A1. Native undo | A different inventory gets fresh input elements even if both quantities match. The Undo button retains application history across owners. Opening another file also clears native field history. | [Keyboard and file changes](../tests/e2e/release-audit.spec.ts), [application history](../tests/e2e/editing.spec.ts) |
| A2. Lost edits after a cancelled download | A link dispatch only prepares a copy. Until the user confirms receipt, the document guards close and replacement and requests a browser navigation warning. Retry uses a fresh verified copy. | [Denied and cancelled transfers](../tests/e2e/release-audit.spec.ts), [guard and retry](../tests/unit/ui/export.test.ts) |
| A3. Ambiguous data | Check linked structures against the occupied count before removing collisions. More structures than inventories are valid. Every otherwise valid claimant of a disputed tile is excluded, even a third claimant. Empty inventories with all 36 values equal to 65535 are discarded before this check. Export cannot target those records. | [Damaged tables and wraparound](../tests/unit/core/StorageConsistency.test.ts), [offline failures](../tests/e2e/release-audit.spec.ts) |
| A4. Source and target confusion | Keep the exact source name above the workspace and the canonical DOS name at download. The backup box refers only to the backup. Totals update independently for fields, buildings and players. | [Duplicates and aliases](../tests/e2e/offline.spec.ts), [review](../tests/unit/ui/review.test.ts) |
| A5. Narrow layouts | Show the full group, player, building, coordinates and projected totals. Rank cards adapt to the panel. Zoom to 400% and use a scrollable directory. Measure the selected row inside the directory, where scrolling actually happens. | [Viewport, labels and map](../tests/e2e/interface.spec.ts), [preview before applying](../tests/e2e/bulk.spec.ts) |
| A6. Stale or misleading text | Preview and apply use the same domain rules. A repaired draft updates a warning without clearing the operand. Both catalogs explain undo, download, backup and editing limits. Numeric placeholders are checked independently of translated prose. | [Batch errors](../tests/unit/ui/bulk.test.ts), [catalogs](../tests/unit/catalogs.test.ts) |

### What the original test suite missed

A test that reads its expected caption from the same translation as the view will accept two swapped captions. A round trip through a reader and writer sharing a wrong offset can also pass. The [inventory contract](../tests/fixtures/inventoryContract.ts) pins both labels and the relative byte address for all 36 fields independently. Reordering the visible goods leaves the binary layout unchanged.

[Export verification](../tests/unit/core/ExportVerification.test.ts) alters only the result of the write operation. The public export then has to reject the candidate and remain usable for a clean retry. The seven cases cover a worker, wrong or partial words, omitted edits, the wrong player and an extra byte. During development, temporarily bypassing final verification failed all seven cases. Swapping the Czech grain and flour labels failed both corresponding contract cases. These experiments were reverted.

The [batch tests](../tests/unit/core/BatchExport.test.ts) sample edits without replacement using 32 repeatable seeds. A separate dense fixture changes 7,200 fields across all 200 inventories and eight players. The expected bytes come from the independent table. The test compares the entire output and verifies that the input stayed intact.

## Maintenance checks

- The risk command always collects fresh Jest coverage before scoring. The pinned analyzer reports local complexity and line execution. Neither metric measures the accuracy of an assertion.
- The documentation checker verifies summaries, parameter names and descriptions, return descriptions, direct throws and application interface members. It runs on TypeScript application and test sources. Review behavior manually, especially for asynchronous completion and examples.
- Existing accurate comments were retained. Corrections explain the file size prefilter, skipped inventories, bounded reads, mock file selection, shared arrays and open typing gestures. The generated API reference includes private methods.
- Illustrations are original SVG artwork. The offline file retains the Preact license. The repository excludes personal save files and game artwork.
