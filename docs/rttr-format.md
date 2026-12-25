# Return to the Roots SAV files

## Compatibility

The editor reads the version 4 container with minor versions 0 and 1 and accepts only three internal snapshot layouts. The version in the outer header alone cannot identify the layout.

| Snapshot | Reference | Goods rows | Job rows | Extra armor counters |
| --- | --- | ---: | ---: | --- |
| 9 | [s25client 0.9.5](https://github.com/Return-To-The-Roots/s25client/tree/v0.9.5/libs/s25main) | 35 | 32 | None |
| 14 | 4bc70639, loaded by ae98f3f4 | 40 | 38 | Five per inventory |
| 15 | [s25client ae98f3f4](https://github.com/Return-To-The-Roots/s25client/tree/ae98f3f488e688a8d0826e9306087fd374a3c23e/libs/s25main) | 40 | 38 | Five per inventory |

Version 14 has the same inventory layout as version 15. Harbor neighbors in version 14 have an ID and distance. Version 15 stores a sea ID between them. The reader selects that width before walking the rest of the map.

The TypeScript implementation follows the file layout. It does not distribute a game engine. Reference files under `libs/s25main` include `SavedFile.cpp`, `Savegame.cpp`, `SerializedGameData.cpp`, `world/MapSerializer.cpp`, `buildings/nobBaseWarehouse.cpp`, `buildings/nobHarborBuilding.cpp`, `BuildingRegister.cpp` and `GamePlayer.cpp`.

## Read path

1. `Container` requires `RTTRSV`. It walks the little-endian outer header, reads the length-prefixed player and game settings blocks and respects inactive player slots. A marker of 1 introduces the uncompressed length, compressed length and one bzip2 stream. Otherwise the marker is the raw snapshot length. The reader limits snapshots to 32 MiB. Names, revision, time, map data, starting frame and settings stay in the original prefix.
2. `Cursor` reads the big-endian snapshot. It starts with `VER` followed by a zero byte, data version, object count and map dimensions. Every vector count uses the encoding of its own record. The editor bounds the map at 1,048,576 tiles. Fog-of-war images contain historical data and never supply inventory fields.
3. `Graph` resolves each object or event inline at its first nonzero ID. Later references contain only the ID. A typed reference can omit the class number. Registering the identity before descending handles cycles. Object and event trailers include the low bits of the ID. The traversal checks each trailer, limits nested definitions to 512 and checks the declared object and event counts. Formula offsets and searches for runs of zeroes would miss nested wares, staff and timers.
4. In storage mode, only a completed HQ, warehouse or harbor with matching class, coordinates, owner and register entry can become editable. The harbor subset must also match the separate harbor register. [Military buildings](rttr-military.md) have their own register, assignment checks and editing rules. Ship queues, expedition costs and reserve counters are traversed without creating extra stock. The reader consumes the Lua section as data and never executes it.
5. The player records follow the map, events and optional economy handler. Distribution, build order and job queues can shift each global inventory. `snapshot.ts` walks these records and consumes the statistical and pact tails. A failed structural check refuses the document. The reader does not simulate or validate every gameplay rule.

### Controller per slot

The lobby and snapshot use the same `PlayerState` byte. Free (0) and locked (2) slots keep their positions. Occupied (1) means human and AI (3) means computer. Only the AI entry has two extra settings bytes before its name. The reader rejects unknown states and a different state in the matching snapshot slot. The controller array uses the original zero-based owner index even if some lobby slots are empty or a player has no buildings. The review reads these roles without writing them back or inferring alliances.

## Inventory order

The Czech inventory uses plural forms of the [game's rank names](https://github.com/Return-To-The-Roots/languages/blob/e6903e5f1046f7ad16a62247df98a5421d1b77c8/rttr-cs.po). Job rows 22 and 24 retain their keys `corporals` and `officers` and display as **Desátníci** and **Plukovníci**. Translation does not affect the save layout.

[The layout](../src/rttr/layout.ts) indexes the engine's goods and jobs separately, starting each at zero. Jobs begin after all 35 goods rows in snapshot 9 or 40 in snapshots 14 and 15. Wine and leather have independent switches. Their disabled rows remain in the file. Changing the menu order leaves the serialized order intact.

| Goods index | Producer | Stable editor key | RttR English | RttR Czech |
| ---: | --- | --- | --- | --- |
| 32 | Butcher | `ham` | Meat | Maso |
| 33 | Pig farm | `pigs` | Ham | Vepř |

The keys follow the production stage shared with Gold. Use [the RttR translations](../src/i18n/rttr.ts) for labels, including accessible names and the review. In French the producer distinguishes two entries called Jambon.

### Warehouse labels

The [warehouse window](https://github.com/Return-To-The-Roots/s25client/blob/ae98f3f488e688a8d0826e9306087fd374a3c23e/libs/s25main/ingameWindows/iwWares.cpp) uses `WARE_NAMES` and `JOB_NAMES`. Resolve the row in `gameData/GoodConsts.cpp` or `gameData/JobConsts.cpp`, then look up its message in the [matching catalogs](https://github.com/Return-To-The-Roots/languages/tree/e6903e5f1046f7ad16a62247df98a5421d1b77c8). Use the warehouse name without a numeric rank suffix. The editor uses plural labels for counts.

| Language | Job 21 | Job 22 | Job 23 | Job 24 | Job 25 |
| --- | --- | --- | --- | --- | --- |
| English | Privates | Privates first class | Sergeants | Officers | Generals |
| Czech | Vojíni | Desátníci | Seržanti | Plukovníci | Generálové |
| German | Schützen | Gefreite | Unteroffiziere | Offiziere | Generäle |
| French | Tireurs | Affranchis | Sous-officiers | Officiers | Généraux |
| Spanish | Soldados rasos | Cadetes | Sargentos | Tenientes | Generales |
| Polish | Szeregowi | Starsi szeregowi | Sierżanci | Oficerowie | Generałowie |
| Russian | Рядовые | Ефрейторы (прапорщики) | Сержанты | Офицеры | Генералы |
| Ukrainian | Рядові | Старші солдати | Сержанти | Офіцери | Генерали |

The review covered all 73 editable items with both add-ons. The two checked sets of game files, 0.9.5 and the client revision above, contain no Ukrainian catalog. Ukrainian labels are project translations. Missing and fuzzy strings also use editorial translations. The Russian second rank changed from Прапорщик in 0.9.5 to Ефрейтор in the newer catalog. The save cannot identify the installed language pack, so the editor shows both names. Keep the two Russian leather trades distinct even when the game uses the same noun twice. Likewise, distinguish iron from iron ore in French.

The [vocabulary test](../tests/unit/rttrVocabulary.test.ts) puts a different quantity at every physical row and compares the decoded keys with an independent table of names. The [component checks](../tests/unit/ui/stockMessages.test.ts) switch editions within one tab, edit the ranks and check the exported bytes.

## Edit and export

A normal row stores two unsigned 32-bit quantities and one policy byte. The displayed count is the editable field. The UI shows the free count when it differs and calculates a floor to protect units already committed. One change to displayed stock produces the same signed change to free stock and the owner's total. The writer combines changes for each owner and row before checking unsigned bounds.

| Boards | Displayed | Free | Player total |
| --- | ---: | ---: | ---: |
| Imported | 20 | 18 | 73 |
| Set to 25 | 25 | 23 | 78 |

The minimum in this example is two. A group replacement takes the largest such minimum across its selected rows, including armor constraints for soldiers. A value of two leaves zero available. The same lower bound applies to an individual field and to a bulk replacement. A rejected batch leaves the whole draft and undo history intact.

For ordinary rows the minimum is `max(0, displayed - free)`. In snapshots 14 and 15 each soldier rank has two armored subsets. Its minimum is `max(armoredDisplayed, displayed - free + armoredFree)`. The first term protects the armored soldiers in the displayed count. The second keeps the free count large enough for the available armored soldiers. Export also checks the player-wide armored subset after combining changes across buildings. Newly added soldiers are ordinary soldiers. The editor preserves the equipped subset of each rank. Spare armor in [military buildings](rttr-military.md) and warehouses contributes to the same player-wide goods counter. Grapes, wine, hides, leather, armor and their professions appear only when their production chain is active. The four water and shield aliases and the internal boat-carrier job retain their original bytes.

Every download starts with a detached copy. `StockPatch` combines military and warehouse deltas for each player, applies the planned four-byte counters and checks every byte of this first pass. [Military changes](rttr-military.md) can also alter individual flag bytes and the length of the snapshot when soldiers or events are added or removed. `Container.encode` retains the original compression mode. It updates the raw length and, for bzip2, the compressed length. The writer opens the result again and compares every decoded byte against the complete plan. Compression can change bytes throughout the packed stream.

The proposed download name for `Island.sav` is `Island-edited.sav`. Check the saved counts before advancing the simulation. In 0.9.5 the warehouse helper event periodically adds or removes a helper to move the count toward 100.

## Multiple headquarters

A player's primary headquarters coordinate is not an inventory index. The editor walks the full warehouse register and identifies each completed headquarters by object ID. Several may have the same owner. Each keeps its own visual and available counts, settings, reserves and map position. The player total receives the sum of all inventory changes exactly once.

The [file-level tests](../tests/unit/rttr.test.ts) exercise separate changes to two human headquarters alongside an untouched computer headquarters in raw and compressed snapshots 9, 14 and 15. To create a native example in the tested engine, follow the [headquarters probe](native-military/README.md#reproduce-a-save-with-multiple-headquarters). Editing a valid HQ in an older save does not require that version of the game to provide a placement cheat.

## Regression checks

`tests/fixtures/rttr.ts` constructs small snapshots with two ports, two stores, two headquarters, a locked seat, a recurring timer reference, a script payload and an economy handler. These fixtures exercise the serialization grammar. They are not playable maps. [The inventory order tests](../tests/unit/rttrWireOrder.test.ts) use an independent table and a distinct quantity for every editable row. They compare complete exports for raw and compressed snapshots, including each combination of the wine and leather switches supported by the version. Separate cases cover all five armored ranks and a harbor with a queued ware, passenger and attacker. Personal saves and the game sources stay outside the repository.

```sh
npm test -- rttr bzip
npm run build
npx playwright test tests/e2e/rttr.spec.ts
```

Before accepting a new snapshot version, load a copy in the matching engine, check building and player totals, advance the game, save again and reload. Test a port during an expedition, soldier reserves, a shipment in progress, unused player slots and each supported add-on. Verify a Gold round trip in the same browser session.
