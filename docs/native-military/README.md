# Military save verification in Return to the Roots

The [probe](verify.cpp) links against the actual game library. It does not import the editor, parse the save in TypeScript or modify the input. Run it on a trusted local save and on the edited download. Keep both sets of output private. They contain full snapshots of the game.

## What this checks

1. Load the complete game. Inspect every active player, warehouse and military building.
2. Check resident IDs, owner, home, rank, hit points and sort order. Check building capacities, coin and armor deliveries and event references against the game scheduler.
3. Save, destroy the game, load the new file and compare the observations exactly.
4. Resume the game. Advance 1,000 game frames, recording intermediate observations so that promotions, deliveries and reassignment can be inspected.
5. Save and reload a second time and compare the observations again.

The engine may upgrade older snapshots on save. The comparison covers the fields in the observations, not binary equality of the native saves. A successful reload alone cannot tell you whether the editor changed the intended soldier. Compare the original and edited observations as described below.

The probe checks the complete engine comparator on every load. While a game
is running, the equipment event can arm a soldier in place. Two equipped
soldiers of equal rank can then appear in reverse ID order until the next
reload. During simulation only, the probe accepts this specific tie and
writes the two observations in ID order. Any difference in identity, rank,
equipment, health or home still fails the comparison.

## Build on Linux

Use a separate working copy of [s25client at ae98f3f4](https://github.com/Return-To-The-Roots/s25client/tree/ae98f3f488e688a8d0826e9306087fd374a3c23e) with its matching submodules and the [upstream build prerequisites](https://github.com/Return-To-The-Roots/s25client/blob/ae98f3f488e688a8d0826e9306087fd374a3c23e/README.md). The probe targets this API. This engine can load snapshots 9, 14 and 15.

Start in the editor repository root. These commands create a temporary checkout. They add one executable to that checkout only.

```sh
set -eu
editor="$PWD"
work="$(mktemp -d)"
git clone https://github.com/Return-To-The-Roots/s25client.git "$work/s25client"
cd "$work/s25client"
git checkout --detach ae98f3f488e688a8d0826e9306087fd374a3c23e
git submodule update --init --recursive
cp "$editor/docs/native-military/verify.cpp" .
cat >> CMakeLists.txt <<'CMAKE'

add_executable(verify-military verify.cpp)
target_link_libraries(verify-military PRIVATE s25Main)
target_compile_options(verify-military PRIVATE -fno-access-control)
CMAKE
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DBUILD_TESTING=OFF -DRTTR_BUILD_UPDATER=OFF -DRTTR_Assert_Enabled=1
cmake --build build --target verify-military --parallel 2
export RTTR_DISABLE_ASSERT_BREAKPOINT=1
export RTTR_PREFIX_DIR="$PWD/build"
export RTTR_DATA_DIR="$PWD/data"
export RTTR_RTTR_DIR="$PWD/data/RTTR"
probe="$PWD/build/bin/verify-military"
```

The GCC option applies only to the probe. It permits read access to private queues, event pointers and counters. No gameplay or serialization code needs to be changed. The CMake option keeps RttR assertions active in a release build. The environment variable prevents the engine from stopping at a debugger breakpoint when an assertion fails. The failure still ends the check.

## Check an edit

Keep the shell open and substitute the absolute paths to both files. Use a fresh output directory for each run. The probe refuses to overwrite an existing one.

```sh
"$probe" /path/to/original.sav "$work/before"
"$probe" /path/to/edited.sav "$work/edited"
node "$editor/docs/native-military/compare.mjs" "$work/before/initial.txt" "$work/edited/initial.txt"
diff -u "$work/before/initial.txt" "$work/edited/initial.txt" || test "$?" -eq 1
```

### Exercise Leather Economy

For a modern save that already uses Leather Economy, run the normal probe above.
Otherwise, the probe can prepare a test copy using the engine's settings API.
The following command enables the add-on only in a local test world. It leaves
the original file untouched. Use a single-player game with occupied military
buildings. Do not treat this as a way to convert a live game.

```sh
"$probe" /path/to/original.sav "$work/leather" --enable-leather
```

Open `$work/leather/initial.sav` in the editor. Fill the armor slots on several
posts and disable armor deliveries on a post with no pending shipments. Run
the normal probe on the edited download **without** the option and compare
the two initial reports.

```sh
"$probe" /path/to/edited.sav "$work/supplied"
node "$editor/docs/native-military/compare.mjs" "$work/leather/initial.txt" "$work/supplied/initial.txt"
```

An `M` row ends with the armor capacity, incoming armor and delivery flag.
A pending equipment timer can spend one suit after 100 frames. Check the
`S` rows for equipped residents. Open `$work/supplied/advanced.sav` for a
second edit. Add a soldier to a post with room while retaining the existing
equipped residents. Compare against the advanced report for this second edit.
Use this version of the probe for both reports, since the columns have changed.

### Reproduce a save with multiple headquarters

An optional local test enters the engine's cheat mode, finds two sites using its placement rule and creates two headquarters for player one. Start from a trusted single-player save with a human in the first slot, an existing headquarters and enough unowned land. If placement fails, use another map and a fresh output directory. Neither the original save nor the installed game is changed.

```sh
"$probe" /path/to/original.sav "$work/extra" --add-headquarters
```

Open `$work/extra/initial.sav` in the offline editor. Change the board count at all three headquarters to different values above their respective minima. Download one file. Run the normal probe on that download **without** the option and compare both initial reports.

```sh
"$probe" /path/to/download.sav "$work/three-edited"
node "$editor/docs/native-military/compare.mjs" "$work/extra/initial.txt" "$work/three-edited/initial.txt"
```

Check the IDs in the `W` rows. All three target warehouses should show their own new counts. Other players keep their original stock. Only the sum of the signed changes belongs in the owner's totals. The normal probe checks both reloads, including one after 1,000 game frames.

### Interpret the reports

The [delta checker](compare.mjs) subtracts each warehouse's visible inventory, the coins and spare armor inside military buildings and their resident soldiers from the owning player's totals. The remaining counts must be unchanged. It also checks the number of live objects against the change in residents, verifies that building ownership is unchanged and checks warehouse and military reservations. Use the same probe for both inputs. Comparing later simulation frames this way would mistake legitimate game activity for an editing error.

The diff should show precisely the requested changes, including their effects on player totals. `initial.txt` describes the downloaded file before any simulation. `step-100.txt` describes the hundredth frame after resuming. `advanced.txt` describes the state after 1,000 frames. A soldier who left a building after loading may have been reassigned by the game according to military settings.

Each line starts with a record type. All counts and IDs are decimal. Players and ranks start at zero.

| Row | Fields in order |
| --- | --- |
| G | Frame, live objects, last object ID, active events, next event ID, maximum rank |
| P | Player, inventory |
| W | Player, building ID, visible inventory, available inventory |
| M | Player, building ID, x, y, type, capacity, present, occupied including reservations, ordered, deployed, defender, distant capturers, coin capacity, stored coins, ordered coins, deliveries enabled, armor, capture, newly built, four event delays, five rank limits |
| S | Building ID, soldier ID, rank, health, armor, healing |

An inventory contains 40 goods, 38 jobs and five armored subsets in the order used by this engine after loading. Coins occupy goods index 28. Soldiers occupy jobs 21 through 25. For the M row, the four event delays refer to coin search, promotion, armor search and armor issue. Zero means no pending event of that kind.

### Example checks

- Add two coins to a guardhouse with one private and no pending delivery. Its owner should gain two coins. With unrestricted training, a private who remains inside can become a sergeant and use both coins. Look for an initial promotion delay and verify that the player's rank totals change with the soldier.
- Change a private to a general in an idle building. Check the same owner and building ID, the new rank and health, unchanged live object count, one fewer private and one additional general in the player inventory.
- Fill a watchtower, then reduce it again. The change in live objects must equal the change in resident count. All unrelated warehouse rows should stay identical before simulation. A restored roster can have different IDs from the original because retired IDs are not reused.
- With a shipment pending, the stored and ordered coins together must fit. Editing a soldier on a mission, a wounded soldier or an armored roster must be blocked before export.

## Scope of the release checks

The headless checks use the game's snapshot reader, writer, event manager and simulation. The engine's local state acts as a host for player zero. No graphical client, networking, new AI commands or interactive battle orders are involved. A successful run only covers the tested states and time interval.

The release matrix included a real snapshot 15 and controlled fixtures generated in the native game libraries. Separate probes adapted to the historical APIs also ran against [0.9.5](https://github.com/Return-To-The-Roots/s25client/tree/397f2b2315e997504d4958bfbdea0af815ce559a) and [snapshot 14](https://github.com/Return-To-The-Roots/s25client/tree/d89de7a9b2cec4f3ded8f483a095e33216690017). The older engines use different method names and inventory layouts. The included probe targets the newer engine only. The game sources, binaries and private saves are excluded from this repository.
