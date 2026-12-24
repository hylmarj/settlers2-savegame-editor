import { Container } from '../../src/rttr/Container';
import { snapshot } from '../../src/rttr/snapshot';

/** Decode counters from physical inventory positions, without consulting the
 * production item catalog. The first 35 or 40 entries are goods.
 * @param bytes - Complete SAV produced by the writer or the test fixture.
 * @returns Snapshot bytes, offsets and direct access to per-owner balances.
 */
export function inspectMilitary(bytes: Uint8Array) {
  const file = new Container(bytes);
  const data = snapshot(file);
  const raw = Buffer.from(file.raw);
  const jobs = data.version === 9 ? 35 : 40;
  /** Read the two inventory ranges affected by a military edit.
   * @param owner - Zero-based player ID.
   * @returns Coin and soldier totals from private through general.
   */
  function balance(owner: number) {
    return [28, jobs + 21, jobs + 22, jobs + 23, jobs + 24, jobs + 25].map((index) =>
      raw.readUInt32BE(data.totals.get(owner)! + index * 4),
    );
  }
  return { file, data, raw, balance };
}
