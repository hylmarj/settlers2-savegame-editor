/**
 * Enumerate all ways to divide a given number of residents between ranks.
 * No permutations of the same garrison are repeated.
 * @param remaining - Soldiers still to assign to a rank.
 * @param slots - Number of ranks yet to fill, starting at five.
 * @returns A stream of rank vectors in ascending military rank order.
 */
export function* distributions(remaining: number, slots = 5): Generator<number[]> {
  if (slots === 1) {
    yield [remaining];
    return;
  }
  for (let n = 0; n <= remaining; n++) {
    for (const rest of distributions(remaining - n, slots - 1)) yield [n, ...rest];
  }
}
