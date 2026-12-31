# The Settlers II savegame editor for Gold Edition and Return to the Roots

[Open the editor in English](https://hylmarj.github.io/settlers2-savegame-editor/) · [Illustrated guide](https://hylmarj.github.io/settlers2-savegame-editor/guide/)

**Back up the entire SAVE folder before editing.** Save your game, quit and make the backup outside the game folder. The editor works on a copy in your browser. The original stays on disk until you replace it yourself.

To work offline, download `Settlers-II-Editor-vX.Y.Z.html` under **Assets** in [the latest release](https://github.com/hylmarj/settlers2-savegame-editor/releases/latest) and open it directly in a browser. `X.Y.Z` stands for the version number. English is the default. Changing the language keeps your draft and your selected building. **Try an example** opens sample data with downloads disabled.

![Getting started](images/welcome.png)

## Return to the Roots (.sav)

1. Use **Open save** or drop your `.sav` file on the page. The editor identifies the game automatically. It supports RttR snapshot versions 9, 14, and 15. A newer nightly can change the internal format. Renaming a file does not convert it.
2. Check the game, player and building coordinates. Pick a headquarters, warehouse or harbor. You can edit goods, soldiers and civilian workers. Extra goods and professions depend on the active add-ons.
3. Try increasing the number of boards in a harbor. If 18 out of 20 boards are available and you enter 25, the new available count is 23. Two boards remain reserved and the player total increases by five. Expedition cargo and units already in the field stay untouched.
4. Review the changes, confirm your backup and download the copy. Check that the download finished. Keep the new `.sav` under a different name alongside the original. Load it in the matching RttR version. Verify the building and player totals, save again and reload. Revert to your backup if the result differs from what you intended.

![RttR harbor after editing the boards. Total 25, available 23, minimum 2.](images/rttr.png)

Use **Civilian workers** in the building toolbar to jump to professions. The butcher produces **Meat** and the pig farm produces **Ham**.

The minimum protects reserved stock and, for soldiers, those already wearing armor. It applies to individual edits and bulk changes. If one log and two boards are reserved, the smallest value you can set for the whole group is 2.

When you are the only human player, the editor selects your headquarters first. If you have lost it, the editor opens your first available warehouse or harbor. In a single-player game, the review flags changes to computer-controlled players even if you are in a later slot. With several human players, it lists everyone whose inventory you changed.

If you have no headquarters, warehouse or harbor left, the editor may select another player's building. Check the owner before editing.

A harbor appears in the list once construction is complete. A harbor site marks where you can build one. A shipyard builds ships.

For `Island.sav` the editor suggests `Island-edited.sav`. Keep both files and load the edited copy in the same version of RttR.

After you resume play, RttR 0.9.5 gradually adjusts the number of helpers in each warehouse toward 100.

In both games, if a player already has several headquarters, each has its own number and stock. Check the owner and coordinates. You can edit them all in one download.

## Military buildings

Start in Storage. Switch to Military buildings and filter the map by player, type or status. Free places exclude reservations. Both maps share one undo history and one download.

Choose a rank, then confirm the change. Arrow keys alone never edit the garrison. Check the buildings and restrictions in the bulk preview before applying. You can undo the whole batch in one step.

In Gold, keep at least one soldier in each occupied post. Turning deliveries off cancels pending requests. Coins already in transit still arrive.

Some controls are locked to protect active orders, soldiers or game events. After loading, the game may send troops back to storage according to your military settings.

In RttR, keep at least one soldier in each occupied post. Only healthy, idle soldiers can be edited. A coin in transit takes up a slot and locks the delivery switch until it arrives.

**Watchtower limits.** In both games a watchtower holds 6 soldiers and 4 coins. If two places are reserved and one coin is in transit, the most you can keep inside is 4 soldiers (4/6) and 3 coins (3/4). With no reservations or orders, the limits are 6/6 and 4/4. Some controls may still be locked.

### Bulk edits

Select a player and an action. Only buildings matching the map filters are included. Choosing all players includes opponents. Check the building and soldier counts before you confirm.

A guardhouse has one private and two free places. Filling them with generals gives you the private and two generals. Converting the original garrison gives you one general. Undo reverses the entire batch.

Restricted buildings are skipped. With Leather Economy, spare armor is separate from armor worn by soldiers.

**Spare armor** · The game equips soldiers. Soldiers wearing armor keep their rank and cannot be removed. An incoming order reserves space and locks the armor delivery switch.

![A fortress with two soldiers and three coins in RttR.](images/military.png)

## Gold Edition for DOS 1.51 (.DAT)

In Gold, Civilian workers includes 24 professions and pack donkeys. Only idle workers in the selected building change. Assigned workers stay at their jobs. Counts can change once the game resumes.

Editing stock in Gold changes the selected building without recalculating all player statistics.

1. Open `TRANS900.DAT` for slot 1 or `TRANS901.DAT` for slot 2. You can also select the `SAVE` folder and choose a slot. The file `MAILS900.DAT` contains messages. If you have a ZIP archive, extract it first.
2. Select a numbered building on the map or in the list. Gold labels player 1 as **You** by convention. The other players are marked as opponents. Check the player and coordinates before editing. The colors distinguish players regardless of alliances.
3. Enter whole numbers without grouping spaces. Set up to 30,000 per good or 9,999 per military rank in each storage building. Use modest increases.
4. Expand the buildings in **Changes**, verify the quantities and confirm your backup. Download the file. Check your downloads folder before selecting **Confirm download**. Use **Download again** if the file is missing.
5. The source name can differ from **DOS filename**. A file named `TRANS901(1).DAT` can contain a different save from `TRANS901.DAT`. Replace only the matching TRANS file in the working folder. Use the exact DOS name shown by the editor and keep all the companion files from the same save.
6. Press F1 and load that slot. Check the selected building, the reserve and any other players you changed. Save to a free slot, reload and compare by player and coordinates. Map numbers can change after saving. Restore the entire backup if anything looks wrong.

### Available soldiers and HQ defenders

In the Gold headquarters book, page two shows available soldiers and page three shows the reserve. When you change the available count for a rank to a positive number, the editor also fills any shortfall in the reserve for that rank. For example, if one defender is missing and you enter 100, you get 100 available soldiers plus that defender. Entering 0 leaves the reserve intact. Unchanged ranks keep their original reserves.

**Changes** lists the extra defenders separately and counts them in the player's net increase. The building warning uses the five available counts. Once you resume play, the game can send soldiers to other buildings.

![The map, selected headquarters, inventory fields and changes in the editor](images/editor.png)

## Find stock

Choose a player in Find stock, then search for an item or select it from the list. Each row edits a single building. The plus buttons add to its current quantity. Restore visible quantities resets just that item in the rows shown. Undo reverses the entire reset.

![Boards in the selected player's headquarters and warehouses.](images/finder.png)

## Working with several buildings

- Zoom to 400% and pan by touch or with the arrow keys while the map has focus. After the zoom controls, use **Skip to inventory** to go straight to the first military rank.
- **Set** replaces each value in the chosen group. **Add** increases each by the specified amount. Adding 10 to each of five ranks gives you 50 more available soldiers. Any new Gold HQ defenders are extra. Check the building and the preview before applying the change.
- **Undo** follows the latest action across buildings and players. **Restore original quantities** only resets the selected building. Use **Go to first invalid quantity** even if the group containing the error is collapsed.
- If the soldier count in a storage building increases and ends above 1,000, a warning appears. The review also warns when a single player gains more than 1,000 soldiers across all buildings. Adding 600 soldiers to each of two warehouses owned by the same player triggers it. A transfer of 600 between two warehouses owned by the same player leaves the net count unchanged. The warnings are a precaution. The actual game limits are unknown. Downloads remain available.
- If you change another quantity after confirming a download, download and confirm the revised copy. Closing the page loses unsaved changes.

## If a file will not open

Open one file directly if the browser cannot select folders or if two copies have identical names, sizes and modification times. For Gold, the alternate name `S900` works only if the file really contains TRANS data. Gold records with ambiguous building coordinates can be omitted. For RttR, use a supported, complete save. Keep the original file until the new copy loads correctly.

[Version history](changelog.html#en) · [Developer guide](architecture.md)
