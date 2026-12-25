import { expect } from '@jest/globals';
import type { inspectMilitary } from './inspectMilitary';

/** Verify the two ends of each fixture timer without using the writer's
 * definitions. The fixture starts at game frame 200.
 * @param save - Decoded candidate with its event directory.
 * @param home - Expected military building ID.
 * @param timers - Inline byte offset, event ID, delay and event kind for each timer.
 * @returns Nothing. Fails if a definition, safety word or manager link differs.
 */
export function verifyTimers(
  { raw, data }: ReturnType<typeof inspectMilitary>,
  home: number,
  timers: readonly (readonly [number, number, number, number])[],
) {
  for (const [at, id, delay, kind] of timers) {
    expect([0, 4, 8, 12, 16].map((n) => raw.readUInt32BE(at + n))).toEqual([
      id,
      home,
      200,
      delay,
      kind,
    ]);
    expect(raw.readUInt16BE(at + 20)).toBe(65535 ^ id);
    expect(raw.readUInt32BE(data.timers.links.get(id)!)).toBe(id);
  }
}
