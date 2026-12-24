import { goldMilitaryLayout } from '../../fixtures/goldMilitary';

/**
 * Assemble an independent DOS reference for the mixed headquarters and
 * watchtower browser scenario. The tower in structure 5 uses garrison 3
 * and belongs to player 0. No production reader or encoder computes these
 * offsets, so moving a write to an adjacent field will fail the comparison.
 * @param source - Unmodified Gold fixture, including the player section.
 * @returns Complete expected download with every unrelated byte preserved.
 */
export function expectedWatchtowerCopy(source: Uint8Array): Buffer {
  const result = Buffer.from(source);
  const { inventories, structures, garrisons } = goldMilitaryLayout;
  result.writeUInt16LE(48, inventories + 2);
  result[structures + 5 * 28 + 8] = 1;
  result[structures + 5 * 28 + 16] = 3;
  result.set([5, 1, 0, 0, 2, 2], garrisons + 3 * 13 + 6);

  // The six player words are coins, all goods, the first two ranks,
  // generals and all people. The demotion itself does not change headcount.
  const owner = result.length - 82578;
  for (const [offset, delta] of [
    [226, 1],
    [258, 1],
    [304, 1],
    [306, -1],
    [312, 1],
    [320, 1],
  ] as const) {
    const at = owner + offset;
    result.writeUInt16LE(result.readUInt16LE(at) + delta, at);
  }
  return result;
}
