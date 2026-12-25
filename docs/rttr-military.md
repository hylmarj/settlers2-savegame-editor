# Military buildings in Return to the Roots

Open an [RttR save](rttr-format.md) and switch from storage to military buildings.
The map and list show posts separately from headquarters, warehouses and harbors.
A save still needs at least one verified storage building somewhere on the map.
The military register can include players who have lost all their warehouses.

Check the owner, coordinates, occupied places and deliveries before editing.
One export includes the pending storage, coin, armor and troop changes for all players.
Keep the original file. When testing the result, inspect it while the game is paused.
Once it resumes, RttR can promote and equip troops, deliver supplies and send excess soldiers
back to a warehouse according to the player's military settings.

## Recognizing a post

The reader walks the complete reference graph, including nested definitions.
A finished post has object class 3. Its building type identifies the expected
size independently of the size byte in its own header. A building site has
class 8 even if it is going to become a fortress. The tile, coordinates, owner
and unique entry in the player's military register must agree.

| Type code | Size | Building | Places | Coin slots | Spare armor slots with Leather Economy |
| ---: | ---: | --- | ---: | ---: | ---: |
| 1 | 0 | Barracks | 2 | 1 | 1 |
| 2 | 1 | Guardhouse | 3 | 2 | 2 |
| 4 | 2 | Watchtower | 6 | 4 | 4 |
| 9 | 3 | Fortress | 9 | 6 | 6 |

[The wire layout](../src/rttr/layout.ts) follows
[MilitaryConsts.h](https://github.com/Return-To-The-Roots/s25client/blob/ae98f3f488e688a8d0826e9306087fd374a3c23e/libs/s25main/gameData/MilitaryConsts.h).
The displayed garrison counts soldiers physically present. Additional claims
come from reinforcements, missions, distant capturers and the defender.
Snapshot 9 counts a defender only while waiting or fighting at the flag.
Snapshots 14 and 15 count the full assignment. Enemy attackers do not occupy
places. A fortress with five residents, two reinforcements and one soldier
on a mission has one free place. The assignment protects its roster from edits.

## What the writer can change

[The post reader](../src/rttr/militaryView.ts) evaluates each capability separately.
A newly built post awaiting occupation, a capture in progress, inconsistent size
or supply data, or an invalid rank ceiling prevents editing that post. The reader
also checks each resident's owner, position and home. Any mismatch locks every
control on the post because spending a coin can trigger a promotion and change
the soldier's own player's job counters.

| Control | Rule |
| --- | --- |
| Coins | Range from zero to the coin capacity minus ordered coins. |
| Armor | With Leather Economy active, range from zero to the armor capacity minus incoming armor. |
| Deliveries | Each switch is available only when there is no shipment of that item to reroute. |
| Ranks and resident count | Keep at least one resident, respect available places, the lobby rank ceiling and all per-rank limits. The roster must pass the checks below. |

### Supplies and timers

[The building decoder](../src/rttr/buildings.ts) reads the common military
assignments first. Offsets in this table start at the following military header.
Multi-byte snapshot integers use big-endian order.

| Offset | Width | Meaning |
| ---: | ---: | --- |
| 0 | 1 | New building flag |
| 1 | 1 | Local coins |
| 2 | 1 | Disabled flag, zero allows deliveries |
| 3 | 1 | Frontier distance category |
| 4 | 1 | Building size |
| 5 | 1 | Capture flag |
| 6 | 4 | Capturing soldiers |
| 10 | Variable | Coin search event, then promotion event |

The variable-length lists that follow contain ordered soldiers, ordered coins,
residents and distant capturers. Versions 14 and 15 also store the five rank
limits, armor balance, armor setting, armor timers and armor orders.

Only snapshots 14 and 15 with Leather Economy enabled expose these controls.
The five rank limits precede the spare armor byte. The next byte is the armor
delivery flag, with one meaning enabled. The coin flag has opposite polarity.
Then come the search and equipment events and a counted list of ordered wares.
A pending shipment occupies one slot even when it has not yet reached the post.
For example, one suit on its way to a watchtower leaves room for three spares.
The number of soldiers wearing armor has no effect on that limit.

The writer does not change the add-on setting. It rejects armor commands for a
snapshot 9 save or a modern game with Leather Economy disabled.

[MilitaryEvents](../src/rttr/MilitaryEvents.ts) preserves existing timer deadlines.
When provisioning a new event it uses the original game frame and a deterministic
delay within the game's range. Enabling delivery or freeing space with deliveries
enabled can start a coin search after 200 frames. A coin and at least one soldier
below the maximum rank can start training after 100 frames. Turning deliveries off
does not prevent training with existing stock. The engine handles the actual
promotions, including single-soldier training when enabled.

Armor search and equipment use the same initial delays but separate event
IDs. The engine can equip a soldier when at least one piece is in storage
and a resident is unarmored, including at the highest rank. Existing deadlines
are preserved. Removing the last piece or the final eligible resident cancels
the equipment event. The engine chooses the recipient after play resumes,
decreases the owner's spare stock and increments the armored rank counter.
No timer changes the saved balance at export time.

A null pointer occupies four bytes. A new timer definition writes five 32-bit
words for its ID, owner ID, start frame, delay and kind, then a 16-bit safety word.
The manager receives the matching four-byte link and advances the event counter.
Taking away the final coin removes the pending promotion at both ends.
The writer checks the owner, kind, definition length and reference count before
relying on a timer. It refuses to delete a shared or unrelated event.

### Residents

[MilitaryPatch](../src/rttr/MilitaryPatch.ts) rebuilds a roster only when all
residents are healthy passive soldiers defined entirely inside the list.
It verifies position, owner, home, hit points, movement, route and healing
state. It protects shared references, active assignments, departures, combat
and existing allocations outside the allowed limits. A protected roster can
still display its ranks and allow independent supply edits.

Each equipped resident keeps the same ID, rank and armor. The number equipped
at each rank is a lower bound when editing the garrison. Other soldiers may
be added, removed or reassigned within the limits. New arrivals start without
armor even when the first resident used as a template is equipped.

A quiet passive soldier uses 47 bytes in snapshot 9 and 48 bytes in snapshots
14 and 15. The job byte at offset 25 holds a value from 21 to 25. Full health
ranges from three to seven hit points. Replacements retain surviving identities
and assign fresh IDs above the saved object counter to additional soldiers.
The armor flag is at offset 35 in snapshots 14 and 15. The
[engine comparator](https://github.com/Return-To-The-Roots/s25client/blob/ae98f3f488e688a8d0826e9306087fd374a3c23e/libs/s25main/figures/nofSoldier.h)
orders each rank by armor status, unequipped first, then by ID. Removing
residents reduces the object count without recycling retired IDs. The writer leaves soldiers in warehouses
unchanged unless the user also edited storage.

### One export

Military supply and rank deltas join the warehouse deltas for each player's
inventory before unsigned bounds and armored subsets are checked. Coin changes
use goods row 28 and spare armor uses row 39. Job rows start after all 35 or
40 goods rows, including hidden entries. The writer uses the original offsets for all changes.
[SnapshotEdits](../src/rttr/SnapshotEdits.ts) sorts replacements, rejects overlaps
and rebuilds the snapshot in one pass. The original compression mode is retained.
The editor reopens the encoded file and compares the entire decoded snapshot
with the planned output before returning a copy.

## Verification

Run the [military regression suite](../tests/unit/rttrMilitary.test.ts) and
[armor checks](../tests/unit/rttrArmor.test.ts) with
`npm test -- rttrMilitary rttrArmor`. The [fixture builder](../tests/fixtures/rttrMilitary.ts)
constructs the four types using explicit offsets and independent expectations.
The tests cover raw and bzip2 files, both owners, combined warehouse and troop
changes, reservations, timer creation and cancellation, and malformed inputs.

The original coin and roster checks used RttR engines for snapshot versions 9, 14 and 15.
They covered all four building types, loading edited copies, saving and
reloading before and after 1,000 game frames. The native harness checks
object identity, home references, roster order, inventories and event links.

For the armor changes, the native test used a snapshot 15 game and a separate
copy with Leather Economy enabled through the engine. Nine edit scenarios
passed both reloads and 1,000 simulated frames each. Tests included filling
16 posts, equipping troops, adding soldiers alongside equipped residents,
canceling pending equipment and keeping space for incoming supplies.

One additional check used a synthetic snapshot 14 variant of that test game.
Each harbor neighbor omitted the four-byte sea ID present in snapshot 15.
Following the same combined edits, the native observations agreed across
both formats immediately and after 1,000 frames. The native engine upgraded
the older snapshot to version 15 when saving its own copy.

See the [native verification instructions](native-military/README.md) and
[verifier source](native-military/verify.cpp). Keep personal saves
and game data out of the repository.

Relevant engine implementations include
[nobMilitary.cpp](https://github.com/Return-To-The-Roots/s25client/blob/ae98f3f488e688a8d0826e9306087fd374a3c23e/libs/s25main/buildings/nobMilitary.cpp),
[nofPassiveSoldier.cpp](https://github.com/Return-To-The-Roots/s25client/blob/ae98f3f488e688a8d0826e9306087fd374a3c23e/libs/s25main/figures/nofPassiveSoldier.cpp)
and [EventManager.cpp](https://github.com/Return-To-The-Roots/s25client/blob/ae98f3f488e688a8d0826e9306087fd374a3c23e/libs/s25main/EventManager.cpp).
