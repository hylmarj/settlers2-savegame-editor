# Gold Edition DOS 1.51 military records

Offsets below start at zero. Multi-byte integers use little-endian order.
The evidence comes from four transport files and the DOS 1.51 game routines
for staffing, promotion, deliveries and player accounting. The executable
studied has SHA-256
`2ca89f363618ff012e29d21d064e39f5b0980b63c93306941ff5232c2cf066d5`.
These observations apply to this format only.

## Military import warnings

The reader counts occupied garrison slots even when the header claims zero.
It can reject an unsafe table before scanning, for example when the capacity
exceeds the DOS limit. The [import result](../src/model/MilitaryImport.ts)
distinguishes these outcomes.

| Evidence | Display and permissions |
| --- | --- |
| Occupancy agrees and every occupied slot resolves | Show all posts. An empty table is the only case that displays 0 / 0. |
| Occupancy agrees and only some posts resolve | Warn that the list is partial. Count and offer only the verified posts. |
| The count is inconsistent, a limit fails or no occupied slot can be verified | Omit the military count and all post controls. Verified storage remains available. |

Filters run on the verified list. A filter with no matches keeps the total
and any import warning. A post that can be identified but cannot be edited
still appears on the map. The detail panel explains known restrictions
such as an unknown delivery flag or an outstanding shipment.

[Import tests](../tests/e2e/military-import.spec.ts) change the allocation
count or capacity in synthetic tables. Offsets in individual saves depend
on the preceding tables and must not be used as format constants.

## How edits work

[DosTables](../src/core/DosTables.ts) locates the tables using the
[transport layout](savegame-format.md). The [reader](../src/core/goldMilitary.ts)
uses reciprocal references and the same wrapped coordinates as storage.
Conflicting posts on one tile are excluded. Verified storage takes priority.
A broken order can disable editing without hiding the building.

[GoldMilitaryPatch](../src/core/GoldMilitaryPatch.ts) validates edits against
the imported post and combines its byte changes with storage edits in
[DosEdits](../src/core/DosEdits.ts). Unknown delivery flags and first
occupations do not authorize any post edits. Reopening must reproduce the
planned state and every byte must match the transaction, including all
unmodified sections.

## Identify a post

Join a 13-byte garrison to a 28-byte structure by the two slot numbers.
Check that the entrance flag and garrison agree on the player. The game
uses the entrance owner when it promotes troops and sets staffing levels.
After a capture the structure can still name the previous owner. In the
sample this byte disagreed with the current owner in 20 of 177 posts.

| Garrison offset | Width | Meaning |
| --- | --- | --- |
| 0 | 2 | Structure slot, or 65535 for an unused slot |
| 2 | 2 | Last frontier class, 0 to 2 |
| 4 | 1 | Current player |
| 5 | 1 | Claimed places, including requests and deployed troops |
| 6 | 1 | Soldiers physically present |
| 7 to 11 | 5 | Five counts in rank order, private to general |
| 12 | 1 | Capacity, checked against the structure type |

| Structure offset | Width | Meaning |
| --- | --- | --- |
| 0 | 1 | Building type |
| 1 | 2 | Entrance flag slot |
| 3 | 1 | Potentially stale player number |
| 4 | 1 | Outstanding supply requests |
| 5 | 1 | Construction progress, 9 for a finished post |
| 6 | 1 | Promotion clock |
| 7 | 1 | Occupation and activity flags |
| 8 | 1 | Bit 0x01 marks a finished post. Bit 0x04 blocks new deliveries |
| 16 | 1 | Low nibble for coins inside, high nibble for outstanding orders |
| 20 | 2 | Garrison slot |
| 26 | 2 | Commissioning number, unrelated to the garrison slot |

The DOS building definitions specify all three limits below. Every military
type accepts good 15, coins. The last column is the clock increment per
eligible building update.

| Type | Post | Soldiers | Coins | Clock step | Sample count |
| --- | --- | --- | --- | --- | --- |
| 25 | Barracks | 2 | 1 | 1 | 23 |
| 26 | Guardhouse | 3 | 2 | 1 | 109 |
| 27 | Watchtower | 6 | 4 | 2 | 24 |
| 28 | Fortress | 9 | 6 | 4 | 21 |

Across the sample, 170 posts had residents and a known active state at byte
7 (0x10 or 0x14). Six had no residents. Four of those carried
0x01 and the other two had active flags with every place claimed. One
further post had a resident and a transitional flag (0x15). Initial
occupation has additional territory and ownership effects. Leave empty
and transitional posts untouched.

## Staffing and promotion

Update the five rank counts and their sum together. Keep at least one
resident and reserve room for every claimed place. A soldier who leaves
on a mission can still occupy a place. A reinforcement reaching the post
adds one to its rank and the resident count and uses a claim if one exists.
Changing resident counts must preserve those claims.

A watchtower has six places and four coin slots. In one real position it
held four residents with two claims and one dispatched coin. The safe
on-site limits were four soldiers and three coins. The game converted one
claim to a resident on arrival. The second claim remained after extended
play. We could not match it to another unit. The game still counts the
claim, so the editor never clears it from the absence of an identifiable
order alone. A second tower without claims kept six residents and four
coins. The delivery switch cannot recall a shipment on the road.

The game recalculates the frontier class and reads the current player's
percentage at player offset 9978 plus that class. It multiplies capacity
by that percentage, rounds down after dividing by 100 and applies a minimum
of one. For example, 60% of a nine-place fortress gives five soldiers.
This value is a staffing target, independent of the physical capacity.

The game requests reinforcements if residents plus claims fall short. When
residents alone exceed the target, the game can send troops back to storage.
It counts claims towards the excess, always leaves one resident and needs
a route home. At player offset 9975 a value of 50 or more sends the weakest
back first and requests strong troops. Lower values reverse the preference.
A saved edit can therefore change again during normal play.

The 16-bit scheduler phase is 12 bytes before the end of the observed
transport files. It wraps every 11,520 simulation ticks. The companion
CNTRL file stores a 32-bit simulation tick count at offset zero. In the
tested slots the phase equals the tick count plus one, modulo 11,520.
Neither clock needs to be edited.

- At phases 46, 94, 142 and every 48 ticks thereafter, an active post
  with a clock below 100 receives the type-specific increment.
- At phases 28, 60, 92 and every 32 ticks thereafter, the game visits up
  to 40 consecutive garrison slots. Holes count. A sweep takes 32 times
  the number of batches, rounded up to include a partial batch. With
  highest occupied index 53 this means two batches and 64 ticks.
- On a visit, a clock strictly above 20 triggers a promotion check and
  resets to zero, even when no coin is consumed. If coins are available,
  the game promotes one soldier from each nonempty rank below general,
  starting at the highest eligible rank. This prevents a second promotion
  for the same soldier in that pass. A successful pass costs one coin
  regardless of how many ranks participated. Staffing is checked next.

Disabling deliveries does not disable training. Preserve the clock and
allow the simulation to take the next turn.

## Coins and orders

For each post match orders by entrance and check their owner. The first
12-byte table, before the structures, carries the supply orders. Coin
orders have 255 at offset 4 and 15 at offset 5. Their count must agree
with both structure byte 4 and the high nibble of byte 16. Stock plus
outstanding orders must fit the type limit.

| Order offset | Width | Meaning |
| --- | --- | --- |
| 0 | 2 | Destination entrance or 65535 for a free slot |
| 3 | 1 | 1 waiting, 3 dispatched |
| 6 | 2 | 65535 while waiting, otherwise the goods slot |
| 8 | 2 | Harbor stage, or 65535 for a direct request |
| 11 | 1 | Current player |

A dispatched coin points to a nine-byte goods record of type 15 whose
word at offset 5 points back to the order. The sample contained 87 waiting
and 20 dispatched military coin orders. Four dispatched coins were going
to posts that had already stopped deliveries.

Stopping deliveries sets bit 0x04 of structure byte 8. The game withdraws
waiting orders and keeps dispatched shipments. Each withdrawal decreases
both outstanding counters by one. A freed order starts with 65535 followed
by ten bytes of 0xCE. Update the order header's 32-bit active count at
offset 16, first free slot at 20 and highest active slot at 24. Use capacity
as the first free slot when full and zero for the highest slot when empty.
Never renumber surviving orders. Restarting deliveries clears bit 0x04.
The game checks for new requests every 240 ticks and skips occupied posts
containing only generals.

Nineteen waiting orders in one file referenced a harbor. Their counts
by harbor were 15, 3 and 1, matching two separate 16-bit counters at offsets
32 and 154 of each 259-byte harbor record. A matching number of requests
targeted the harbors themselves. Releasing a staged order also affects
the harbor. Preserve such routes and keep their delivery switch locked
until that operation has a full in-game round trip.

## Player totals

Eight player records follow the final transport table. Each spans 10,053
bytes. Current holdings are 16-bit counters maintained incrementally.

| Player offset | Meaning |
| --- | --- |
| 226 | Coin total, good 15 in the block starting at 196 |
| 258 | Aggregate goods |
| 304, 306, 308, 310, 312 | Five rank totals, jobs 22 to 26 in the block starting at 260 |
| 320 | Aggregate personnel |

The game updates these counters during promotion. It caps a decrement at
the available item count and applies that same decrement to the aggregate.
Existing saves can contain lower totals than the sum of the visible local
holdings. Apply the edit's deltas without rebuilding the entire economy
from a partial list of structures. Production history and staffing policy
are separate from current holdings.

## Multiple headquarters in Gold

A player can own more than one headquarters. In a DOS 1.51 unlimited
game, the built-in WINTER mode offered Build headquarters on suitable
unclaimed land outside the borders. The new building started with its
own supplies even before a road connected it to the existing settlement.

All three headquarters in the resulting test save used structure type
24. Each had its own entrance and its own 141-byte inventory. The word
at structure offset 16 selected the inventory slot, and the word at
inventory offset 138 pointed back to the structure. Structure byte 5 was
0xCF on all three headquarters. The progress check for military posts
therefore does not apply here. Neither a road to the original headquarters
nor a unique headquarters per player is required.

The editor opened all seven storage inventories without skipping any.
A test changed boards, coins and generals in the second headquarters of
one player from 44, 0 and 0 to 378, 103 and 73. Gold loaded the exported
copy and saved it again in a separate slot. Reopening that file confirmed
the three requested values. The corresponding fields in the original
headquarters and the other player's headquarters stayed unchanged.

## Gold HQ reserves and free soldiers

A finished type 24 headquarters stores two separate sets of counts.
The inventory contains soldiers available for dispatch. The headquarters
can also hold defenders. Each rank has its own reserve and its own target.

| Rank in file order | Available, inventory word | Reserve, structure byte |
| --- | --- | --- |
| Private | 106 | 20 |
| Corporal | 108 | 21 |
| Sergeant | 110 | 22 |
| Officer | 112 | 23 |
| General | 114 | 24 |

The high four bits hold the target. The low four bits hold the number
already assigned. Both range from 0 to 15. For example, 0x31 means one
assigned defender with a target of three. A byte of 0xFF means 15 out
of 15 at a headquarters. Never apply this layout to a warehouse, harbor
or military post.

The game checks each rank independently every 48 simulation ticks.
Where the reserve is short and a soldier is available, one moves from
the inventory to the reserve. Raising a target in the game also triggers
a check. Lowering a target releases a defender if the reserve now exceeds
the target. This local transfer does not change player-wide troop totals.

When a rank changes to a positive count, filling its outstanding
reserve at export keeps the requested quantity available after the check.
Preserve the target, unrelated ranks and the reserves of other buildings.
Zero never adds a defender. A current count above its target is
inconsistent and should never be silently rewritten. The game can still
send reinforcements, recruit new soldiers or use defenders in battle.

### Verification with DOS 1.51

- A headquarters with targets of one, one private assigned and no other
  defenders showed 100 available in all five ranks before the check.
  After the check it showed 100, 99, 99, 99 and 99, plus five defenders.
  Two in-game saves confirmed those numbers. Player rank totals did not
  change during this transfer.
- Another test started with all five reserves full and 200 available per
  rank. The game still showed 200 for every rank in the resaved inventory
  after the next reserve check.
- Two headquarters belonging to the same player, including a new one
  placed with WINTER, each held one defender and 100 free soldiers per
  rank. After 90 simulation ticks and two checks, both still had exactly
  those counts in the resaved game.
- In a separate test the reserve targets were 15, 0, 9, 10 and 1. An
  initial reserve of 12, 0, 5, 10 and 0 rose to 13, 0, 6, 10 and 1 after
  the first check. All targets were met after 225 simulation ticks.
  Training also produced new privates during that test.

The revision was also tested with two headquarters set to 100 and 200
available soldiers per rank respectively. Both retained the edited values
after resuming, saving, reloading and saving again. In another game an
empty fortress drew privates from storage. This is a separate movement.
The editor does not try to predict the next order.

The inventory writer targets local stock and the assigned defenders only.
It keeps the existing DOS storage contract for historical player counters.
The player deltas above concern military post edits. The change review
reports the local head count difference including newly supplied guards.

## Reproduce the checks

Use a private copy of an entire DOS 1.51 SAVE directory. Compare one
[verified copy](verification.md) with its source immediately after a
paused load, then resume, save to a spare slot and reload that slot.
Expect the game to change staffing, promotions and deliveries as time passes.

The [fixture](../tests/fixtures/goldMilitary.ts) constructs a post of each
type, a sparse slot, a captured fortress and a coin request. The
[write checks](../tests/unit/core/goldMilitaryWriting.test.ts) exercise
cancellations and owner totals. [Multiple headquarters](../tests/unit/core/goldHeadquarters.test.ts)
have separate slots even when a military structure has the same numeric
ID as one inventory. Run `npm run test:rosters` for every nonempty rank
distribution at all four capacities. These synthetic tests do not need
a game installation or any private save.
