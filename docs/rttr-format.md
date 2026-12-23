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
4. Only a completed HQ, warehouse or harbor with matching class, coordinates, owner and register entry can become editable. The harbor subset must also match the separate harbor register. Ship queues, expedition costs and reserve counters are traversed without creating extra stock. The reader consumes the Lua section as data and never executes it.
5. The player records follow the map, events and optional economy handler. Distribution, build order and job queues can shift each global inventory. `snapshot.ts` walks these records and consumes the statistical and pact tails. A failed structural check refuses the document. The reader does not simulate or validate every gameplay rule.

## Edit and export

A normal row stores two unsigned 32-bit quantities and one policy byte. The displayed count is the editable field. The UI shows the free count when it differs and calculates a floor to protect units already committed. One change to displayed stock produces the same signed change to free stock and the owner's total. The writer combines changes for each owner and row before checking unsigned bounds.

| Boards | Displayed | Free | Player total |
| --- | ---: | ---: | ---: |
| Imported | 20 | 18 | 73 |
| Set to 120 | 120 | 118 | 173 |

The floor in this example is two. Each armored rank in versions 14 and 15 is a protected subset of the corresponding rank. Newly added soldiers are ordinary soldiers. The editor leaves the armor counts unchanged. Grapes, wine, hides, leather, armor and their professions appear only when their production chain is active. The four water and shield aliases and the internal boat-carrier job retain their original bytes.

Every download starts with a detached copy. `StockPatch` permits only the planned four-byte fields. `Container.encode` retains the input compression mode, replacing only the compressed length and payload when necessary. The writer opens the result again and compares every uncompressed byte against the original and the plan. Compression can change bytes throughout the packed stream.

## Regression checks

`tests/fixtures/rttr.ts` constructs small snapshots with two ports, two stores, two headquarters, a locked seat, a recurring timer reference, a script payload and an economy handler. These fixtures exercise the serialization grammar. They are not playable maps. The tests calculate expected offsets independently of `layout.ts`. Personal saves and the game sources stay outside the repository.

```sh
npm test -- rttr bzip
npm run build
npx playwright test tests/e2e/rttr.spec.ts
```

Before accepting a new snapshot version, load a copy in the matching engine, check building and player totals, advance the game, save again and reload. Test a port during an expedition, soldier reserves, a shipment in progress, unused player slots and each supported add-on. Verify a Gold round trip in the same browser session.
