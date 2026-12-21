import { encodeFixture } from './encodeFixture';

/** Independent byte address of the first inventory in the fully occupied fixture. */
export const denseInventoryStart = 18 + 200 * 38 + 8 + 5 * 34 + 9 + 18 + 12 + 2 + 200 * 28;

/**
 * Fill all 200 inventory slots across eight players. Each row has twenty
 * entrances. Player indices repeat from zero to seven. The first eight
 * slots are headquarters, the last eight are harbors and the rest are
 * warehouses. Reversing building IDs exposes accidental index assumptions.
 * @returns A fresh roadless save with a distinct log count in every inventory.
 * @example const { world } = SaveGame.open(createDenseSave());
 */
export function createDenseSave(): Uint8Array {
  const ids = Array.from({ length: 200 }, (_, id) => id);
  const flags = ids.map((id) => [4 + (id % 20) * 4, 3 + Math.floor(id / 20) * 8, id % 8] as const);
  const storage = ids.map((id) => {
    const type = id < 8 ? 24 : id < 192 ? 22 : 23;
    return [id, 199 - id, type, id % 8, id, id + 1, 22, 34, 3, 0] as const;
  });
  return encodeFixture({ flags, roads: [], storage, structureCount: 200, inventoryCount: 200 });
}
