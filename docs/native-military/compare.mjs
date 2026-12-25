import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// These offsets refer to the current native probe's output, including for
// older saves upgraded in memory. They do not refer to bytes in a SAV.
const goods = 40;
const inventoryLength = goods + 38 + 5;
const coins = 28;
const armor = 39;
const privateJob = goods + 21;
const widths = { G: 7, P: 1 + inventoryLength, W: 2 + 2 * inventoryLength, M: 31, S: 6 };
const postFields = {
  owner: 0,
  present: 6,
  occupied: 7,
  balance: 13,
  deliveries: 15,
  armor: 16,
  search: 19,
  promotion: 20,
  armorSearch: 21,
  equip: 22,
  orderedArmor: 29,
  armorDelivery: 30,
};
const editableColumns = new Set([
  postFields.present,
  postFields.occupied,
  postFields.balance,
  postFields.deliveries,
  postFields.search,
  postFields.promotion,
]);
const armorColumns = new Set([
  postFields.armor,
  postFields.armorSearch,
  postFields.equip,
  postFields.armorDelivery,
]);

/**
 * Parse a fresh, complete observation. Keep identity keys independent of row
 * order. A pre-existing file should never be mixed with a partial rerun.
 * @param {string} path - Path to initial.txt written by verify.cpp.
 * @returns {object} A map per row type, keyed by player, building or soldier ID.
 */
function readFrame(path) {
  const frame = { G: new Map(), P: new Map(), W: new Map(), M: new Map(), S: new Map() };
  for (const line of readFileSync(path, 'utf8').trim().split(/\r?\n/)) {
    const [tag, ...values] = line.split(/\s+/);
    const row = values.map(Number);
    assert.ok(Object.hasOwn(widths, tag) && row.length === widths[tag], 'Malformed row in ' + path);
    assert.ok(
      row.every((n) => Number.isSafeInteger(n) && n >= 0),
      'Invalid number in ' + path,
    );
    const id = tag === 'G' ? 0 : row[tag === 'P' ? 0 : 1];
    assert.ok(!frame[tag].has(id), 'Duplicate ' + tag + ' ID ' + id);
    frame[tag].set(id, row);
  }
  assert.ok(frame.G.size === 1 && frame.P.size > 0, 'Missing game or players in ' + path);
  return frame;
}

/**
 * Compute the part of each global inventory outside editable storage and
 * physical garrisons. This includes workers on the map and supplies in transit.
 * @param {object} frame - One native observation before advancing time.
 * @returns {Map} Untouched inventory counts by player and physical item index.
 */
function outside(frame) {
  const remaining = new Map();
  for (const [owner, row] of frame.P) remaining.set(owner, row.slice(1));
  for (const [owner, , ...counts] of frame.W.values()) {
    // The global inventory includes reserved goods. Subtract the visual count once.
    const player = remaining.get(owner);
    assert.ok(player, 'Unknown warehouse owner ' + owner);
    for (let i = 0; i < inventoryLength; i++) player[i] -= counts[i];
  }
  const residents = new Map();
  for (const [id, post] of frame.M) {
    const player = remaining.get(post[postFields.owner]);
    assert.ok(player, 'Unknown owner at building ' + id);
    player[coins] -= post[postFields.balance];
    player[armor] -= post[postFields.armor];
    residents.set(id, 0);
  }
  for (const [post, , rank] of frame.S.values()) {
    assert.ok(frame.M.has(post) && rank < 5, 'Invalid troop at building ' + post);
    const owner = frame.M.get(post)[postFields.owner];
    remaining.get(owner)[privateJob + rank]--;
    residents.set(post, residents.get(post) + 1);
  }
  for (const [id, count] of residents) {
    assert.equal(count, frame.M.get(id)[postFields.present], 'Resident count at ' + id);
  }
  return remaining;
}

/**
 * Keep existing residents at home and leave protected soldiers untouched.
 * The hit point table belongs to the supported RttR revision.
 * @param {object} before - Original resident observations.
 * @param {object} after - Edited resident observations.
 * @returns {void} Throws if a soldier moved, lost protection or reused a retired ID.
 */
function checkResidents(before, after) {
  const maxHealth = [3, 4, 5, 6, 7];
  const oldCounter = before.G.get(0)[2];
  for (const [id, row] of before.S) {
    const [post, , rank, hp, armor, healing] = row;
    const next = after.S.get(id);
    if (armor || healing || hp < maxHealth[rank]) {
      assert.deepEqual(next, row, 'Protected soldier ' + id);
    }
    if (next) assert.equal(next[0], post, 'Soldier home ' + id);
  }
  for (const [id, row] of after.S) {
    const previous = before.S.get(id);
    if (!previous) assert.ok(id > oldCounter, 'Reused soldier ID ' + id);
    if (previous && previous[2] === row[2]) {
      assert.deepEqual(previous, row, 'Soldier metadata ' + id);
      continue;
    }
    const [, , rank, hp, armor, healing] = row;
    assert.ok(
      rank <= after.G.get(0)[5] && hp === maxHealth[rank] && !armor && !healing,
      'Invalid replacement ' + id,
    );
  }
}

/**
 * Compare quantities and reservations without using the editor's parsers or
 * dictionaries. The scheduler may allocate fresh event IDs for new timers.
 * @param {object} before - Original game immediately after loading.
 * @param {object} after - Edited copy immediately after loading in the same engine.
 * @returns {void} Throws on an inconsistent observation.
 */
function compare(before, after) {
  const a = before.G.get(0);
  const b = after.G.get(0);
  assert.equal(a[0], b[0], 'Game frame');
  assert.equal(a[5], b[5], 'Maximum rank');
  assert.equal(a[6], b[6], 'Leather Economy');
  assert.equal(b[1] - a[1], after.S.size - before.S.size, 'Live object count');
  assert.ok(b[2] >= a[2] && b[4] >= a[4], 'Retired object or event IDs');
  for (const tag of ['P', 'W', 'M']) {
    assert.deepEqual(new Set(before[tag].keys()), new Set(after[tag].keys()), tag + ' IDs');
  }
  for (const [id, row] of before.W) {
    const next = after.W.get(id);
    assert.equal(row[0], next[0], 'Warehouse owner at ' + id);
    for (let i = 2; i < inventoryLength + 2; i++) {
      const actual = i + inventoryLength;
      assert.equal(
        row[i] - row[actual],
        next[i] - next[actual],
        'Reservation at ' + id + ' index ' + (i - 2),
      );
    }
  }
  let timerDelta = 0;
  for (const [id, row] of before.M) {
    const next = after.M.get(id);
    // Armor shipments reserve storage and protect their existing destination.
    if (row[postFields.orderedArmor]) {
      assert.equal(
        row[postFields.armorDelivery],
        next[postFields.armorDelivery],
        'Armor orders at ' + id,
      );
    }
    for (const i of [
      postFields.search,
      postFields.promotion,
      postFields.armorSearch,
      postFields.equip,
    ]) {
      timerDelta += Number(next[i] > 0) - Number(row[i] > 0);
      if (row[i] && next[i]) assert.equal(row[i], next[i], 'Event deadline at ' + id);
    }
    for (let i = 0; i < row.length; i++) {
      if (!editableColumns.has(i) && !(a[6] && armorColumns.has(i))) {
        assert.equal(next[i], row[i], 'Military building ' + id + ' column ' + i);
      }
    }
    const { occupied, present } = postFields;
    assert.equal(
      row[occupied] - row[present],
      next[occupied] - next[present],
      'Reserved places at ' + id,
    );
  }
  assert.equal(b[3] - a[3], timerDelta, 'Active scheduler entries');
  checkResidents(before, after);
  assert.deepEqual(outside(before), outside(after), 'Player totals outside edited buildings');
}

assert.equal(
  process.argv.length,
  4,
  'Usage: node compare.mjs before/initial.txt edited/initial.txt',
);
compare(readFrame(process.argv[2]), readFrame(process.argv[3]));
console.log('Object counts, reservations and player deltas agree.');
