import { strict as assert } from 'node:assert';
import { preparePostBatch } from '../../src/domain/preparePostBatch';
import type { PostOperation } from '../../src/domain/PostOperation';
import type { MilitaryBuilding } from '../../src/model/MilitaryBuilding';
import { RttrSave } from '../../src/rttr/RttrSave';
import { militaryFixture } from '../fixtures/rttrMilitary';
import { distributions } from './distributions';

/**
 * Compare an absolute roster computed by the matrix with the sparse plan.
 * A target removing even one protected resident must be rejected in full.
 * @param post - Synthetic revision with complete ranks and equipment counts.
 * @param action - Recruitment or regrouping operation under test.
 * @param target - Independently calculated roster before armor restrictions.
 * @param units - Soldiers added, removed or reassigned once.
 * @param rank - Recruitment rank, absent for conversions and reductions.
 * @returns Nothing. Any mismatch fails the matrix immediately.
 */
function check(
  post: MilitaryBuilding,
  action: PostOperation,
  target: readonly number[],
  units: number,
  rank?: number,
): void {
  const denied = post.armoredRanks!.some((floor, i) => floor > target[i]!);
  const changed = !denied && units > 0;
  const { preview, changes } = preparePostBatch([post], post.owner, action, rank);
  assert.equal(preview.selected, 1);
  assert.equal(preview.reserved, post.reserved);
  assert.equal(preview.restricted, Number(denied));
  assert.equal(preview.changed, Number(changed));
  assert.equal(preview.unchanged, Number(!denied && !changed));
  assert.equal(preview.units, denied ? 0 : units);
  assert.deepEqual(changes, changed ? [{ id: post.id, ranks: target }] : []);
}

/**
 * Derive recruitment by filling empty places and conversions by counting
 * soldiers currently outside the requested rank. A reduction keeps only
 * the sole equipped soldier, or the strongest if nobody wears armor.
 * @param post - A nonempty roster with either no or all spare places reserved.
 * @returns Number of independent previews tested on this roster.
 */
function checkRoster(post: MilitaryBuilding) {
  const size = post.present!;
  const ranks = post.ranks!;
  const room = post.capacity - size - post.reserved!;
  const protectedRank = post.armoredRanks!.findIndex((n) => n > 0);
  const strongest = [...ranks].reverse().findIndex((count) => count > 0);
  const survivor = protectedRank < 0 ? 4 - strongest : protectedRank;
  check(post, 'privates', [size, 0, 0, 0, 0], size - ranks[0]!);
  check(post, 'generals', [0, 0, 0, 0, size], size - ranks[4]!);
  check(
    post,
    'oneDefender',
    ranks.map((_, i) => Number(i === survivor)),
    size - 1,
  );
  for (const [rank, count] of ranks.entries()) {
    const target = [...ranks];
    const add = Number(room > 0);
    target[rank] = count + add;
    check(post, 'addSoldier', target, add, rank);
    target[rank] = count + room;
    check(post, 'fillRanks', target, room, rank);
  }
  return 3 + 2 * ranks.length;
}

/**
 * Exercise every nonempty distribution under the four physical capacities.
 * Test each free bed count against both extremes of reservations. Repeat
 * with the first resident of every occupied rank wearing armor. These are
 * synthetic capability combinations, independent of codec-specific locks.
 * @returns Number of military previews checked across all action variants.
 */
export function verifyBatches(): number {
  const game = new RttrSave(militaryFixture().bytes);
  let checked = 0;
  for (const source of game.world.military!) {
    for (let present = 1; present <= source.capacity; present++) {
      for (const ranks of distributions(present)) {
        for (const reserved of new Set([0, source.capacity - present])) {
          for (const armoredRanks of [ranks.map(() => 0), ranks.map((n) => Number(n > 0))]) {
            checked += checkRoster({ ...source, present, ranks, reserved, armoredRanks });
          }
        }
      }
    }
  }
  // 2,537 distributions plus 1,562 with spare beds, two armor states and 13 actions.
  assert.equal(checked, (2537 + 1562) * 2 * 13);
  return checked;
}
