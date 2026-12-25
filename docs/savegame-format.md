# The DOS 1.51 transport file

One saved position spans several files with the same three-digit suffix. Only
`TRANS900.DAT` holds the transport and inventory data for slot 1. Its companion
files must stay together. The same rule applies to `TRANS901.DAT` for slot 2.
Back up the whole SAVE directory before replacing a file.

These notes describe the layout accepted by the editor. They come from direct
observation of DOS 1.51 files. The [archived inventory description](https://settlers2.net/documentation/siedler-welt.de/trans.dat/)
documents the order of goods and personnel. The [map format overview](https://settlers2.net/documentation/map-files/)
explains how the files in a save fit together. Other game versions may differ.

## Addressing

All offsets below are in bytes, all numbers are unsigned and multi-byte
fields are little-endian. Coordinates and player indices start at zero.
Only the UI adds one to the player index.

The transport network has sparse entries of different lengths. A warehouse
can disappear, leaving a gap. A later building keeps its inventory index.
Never derive an owner from position in a list or assume a fixed offset for
the first inventory. Follow the actual counts and links.

### Transport network

The 18-byte header contains a 16-bit signature of 11100 at offset 0,
width and height at 2 and 4, flag and road capacities at 6 and 8, and
the number of occupied flags at 12.

| Section | Length | Fields relative to the record start |
| --- | --- | --- |
| Empty flag or road | 2 | Word 0 |
| Occupied flag | 38 | Word 1 at 0, X and Y at 4 and 6, owner byte at 35 |
| Road table header | 8 | Capacity at 0, occupancy at 2 |
| Occupied road | 16 + 4 per step | Word 1 at 0, flag IDs at 4 and 6, step count at 14 |

Each step is a pair of 16-bit coordinates. The decoder consumes every
described step, even for roads it cannot draw. It excludes invalid endpoints,
mixed ownership, out-of-map points and paths longer than the sum of map
dimensions. The drawing budget is 65,536 intermediate points. That limit
bounds memory use and does not change inventory addresses.

### Fixed-width tables

Each table has a 34-byte descriptor. Its 32-bit fields include allocated
capacity at 0, maximum capacity at 4, record width at 12, occupied count at
16 and body length at 30. The word at 28 must be 1. Capacity times record
width must equal body length. The occupied count alone cannot identify the
last allocated record.

Read these sections in order after the road records.

1. Tables with record widths 9, 18 and 12, followed by two opaque bytes.
2. A 28-byte building table and a 141-byte inventory table. The supported
   profile permits up to 200 allocated inventory slots.
3. Tables with record widths 259, 31, 13 and 36.
4. A block of 8,929 bytes.
5. Tables with record widths 12, 170 and 4.
6. At least 82,578 trailing bytes. Preserve additional data verbatim.

### Building identity

The word at inventory offset 138 is the building index. A value of 65535
marks a free slot, even if the remaining bytes still contain old data. A
warehouse with zero goods is valid. For every other slot, inspect the
referenced building.

| Building offset | Field | Check |
| --- | --- | --- |
| 0 | Type byte | 22 warehouse, 23 harbor, 24 headquarters |
| 1 | Flag index | Points to an occupied entrance on the map |
| 3 | Owner byte | Matches the flag owner, in the range 0 to 7 |
| 16 | Inventory index | Points back to the original slot |

The building is one row northwest of its entrance. On even flag rows,
subtract one from X. On odd rows keep X. Subtract one from Y and wrap
both coordinates at the map edges.

The inventory header must count every non-free slot, including broken links.
The building header must declare at least as many occupied structures as
there are verified inventory links. Other buildings without storage can make
the count larger. Each verified link has a unique backlink, so two such
links still count as two structures if their positions coincide. A mismatch
in either check stops the import.

The editor counts an occupied inventory as skipped if its link fails the
checks above or if all 31 base goods and five soldier words are 65535.
Stale worker counts cannot restore this record. It contributes neither to
the linked count nor to collision detection.
A valid building on the same tile remains eligible. The editor groups the
remaining buildings by their wrapped map tile. When several buildings claim
one tile, the editor skips every claimant, even if they belong to the same
player or reference different flags. This is a conservative editing rule for
ambiguous locations. Other buildings remain editable. An export that targets
even one skipped slot fails as a whole. A broken table boundary or a file
without any verified storage also prevents editing.

One player can own several headquarters, including a new headquarters
placed outside the original territory. Resolve each inventory separately.
A disconnected road network is valid. Two structures that claim the same
inventory cannot both pass the reciprocal link check.

### Military buildings

The [DOS military codec](gold-military.md) also uses the structure table.
A completed military building links to a separate 13-byte garrison record.
The editor checks its current owner against the entrance flag and verifies
coin orders against physical shipments. Military edits can change the
resident rank bytes and their sum, coin stock, delivery bit, waiting orders,
their allocation metadata and current player counters. The writer preserves
staffing policy, deployment claims, training clocks and coins in transit.
[Military import warnings](gold-military.md#military-import-warnings) are
independent of rejected storage records. The editor can still export edits
to verified storage if the military count is inconsistent.

## Editing storage quantities

Storage edits change individual 16-bit words. [stockOffsets.ts](../src/core/stockOffsets.ts)
maps stable keys to their byte displacements. The base address for a quantity is
the first inventory body byte plus 141 times the slot index.

| Byte range in one inventory | Content | Editor behavior |
| --- | --- | --- |
| 0 through 61 | 31 goods | Editable up to 30,000 each |
| 62 through 105 | 22 civilian occupations | Editable up to 30,000 each |
| 106 through 115 | Five military ranks | Editable up to 9,999 each |
| 116 through 121 | Scouts, shipwrights and pack donkeys | Editable up to 30,000 each |
| 122 through 137 | Uninterpreted fields | Preserved |
| 138 through 140 | Building reference and final byte | Preserved |

For example, the generals in inventory 3 occupy the word at
`inventoryStart + 3 * 141 + 114`. The amount 500 becomes the bytes
`F4 01`. This slot may belong to any player. Use the records returned by
`SaveGame.open` to identify it.

The ceilings are editor policy. Existing values above them survive unrelated
edits. The game's own total population capacity is outside this check.
The five rank words count available soldiers. For a changed positive rank
at a verified headquarters, the writer also fills a shortfall in the
[separate defence reserve](gold-military.md#gold-hq-reserves-and-free-soldiers).
Zero, unchanged ranks and other inventories leave the reserve bytes alone.
Military posts use a separate table.

### Civilian workers and pack donkeys

Each verified HQ, warehouse and harbor has the same 25 civilian words.
Their order on disk differs from both the DOS personnel window and the
RttR job list. A marker check in English DOS 1.51 used the zero-based
word number as the quantity. For instance, the scout icon showed 58,
the shipwright showed 59 and the pack donkey showed 60.

| First byte | Jobs, one little-endian word each |
| --- | --- |
| 62 | Helper, woodcutter, fisher, forester, carpenter |
| 72 | Stonemason, hunter, farmer, miller, baker |
| 82 | Butcher, miner, brewer, pig breeder, donkey breeder |
| 92 | Iron founder, minter, metalworker, armorer, builder |
| 102 | Leveler, geologist |
| 116 | Scout, shipwright, pack donkey |

The five ranks occupy the intervening bytes 106 through 115. A civilian
batch skips those words. The pack donkey is an available animal. The
donkey breeder is a worker at byte 90, and pigs are a separate good at
byte 6. Changing these quantities does not move people already on roads,
change workers assigned to buildings or rewrite player-wide statistics.
Helper recruitment, deliveries and assignments can change the displayed
counts when play resumes.

The [independent DOS reference](../tests/fixtures/goldWords.ts) lists the
positions in personnel window order. Its tests check each word against a
full expected export, including all surrounding records.

## Export contract

`SaveGame.open` copies the input once. Each call to `export` starts with
that unchanged snapshot and takes the complete list of edits. Duplicate
targets, impossible counts, unverified records and all-no-op batches fail.
Each candidate must parse successfully. The verifier checks the length,
every byte against the edit plan, building identities, post revisions and storage values before
returning the copy. Only a fresh call to `open` starts a new baseline.

The synthetic [fixture](../tests/fixtures/createSave.ts) deliberately uses
different flag, structure and inventory numbers. It has no player data and
does not represent a complete playable slot. When extending the format,
first add an independent fixture that exercises the new layout. Keep
unknown fields read-only until their semantics are verified.
