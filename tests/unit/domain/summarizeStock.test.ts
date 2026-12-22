import { describe, expect, it } from '@jest/globals';
import { EditSession } from '../../../src/domain/EditSession';
import { summarizeStock } from '../../../src/domain/summarizeStock';
import { ranks } from '../../../src/model/items';
import { building, snapshot } from './fixtures';

describe('summarizeStock', () => {
  it('shares immutable summaries across views and reuses them after undo', () => {
    const home = building(0);
    const enemy = building(7, { privates: 300 });
    const session = new EditSession([home, enemy]);
    const initial = summarizeStock(session, home);
    const other = summarizeStock(session, enemy);
    expect(Object.isFrozen(initial)).toBe(true);
    expect(other.army).toBe(300);
    session.edit(0, 'privates', '');
    expect(summarizeStock(session, home).army).toBeNull();
    expect(summarizeStock(session, enemy)).toBe(other);
    session.undo();
    expect(summarizeStock(session, home)).toBe(initial);
  });

  it('keeps the same building address independent across documents', () => {
    const home = building(0);
    const first = new EditSession([home]);
    const second = new EditSession([home]);
    first.edit(0, 'boards', '900');
    expect(summarizeStock(first, home).boards).toBe(900);
    expect(summarizeStock(second, home).boards).toBe(22);
  });

  it('counts all ranks and supplies for just the requested building without ending a gesture', () => {
    const home = building(0);
    const enemy = building(7, {
      privates: 1,
      corporals: 2,
      sergeants: 3,
      officers: 4,
      generals: 5,
    });
    const session = new EditSession([home, enemy]);
    session.edit(0, 'boards', '777');
    session.edit(7, 'logs', '00006');
    session.edit(7, 'stones', '0');
    session.edit(7, 'generals', '10');
    const before = snapshot(session);
    expect(summarizeStock(session, enemy)).toEqual({
      logs: 6,
      boards: 22,
      stones: 0,
      army: 20,
      initialArmy: 15,
      large: false,
    });
    expect(snapshot(session)).toEqual(before);
    session.edit(7, 'generals', '100');
    session.undo();
    expect(summarizeStock(session, enemy).army).toBe(15);
  });

  it.each([
    { original: 0, current: 0, large: false },
    { original: 1, current: 1000, large: false },
    { original: 1, current: 1001, large: true },
    { original: 1200, current: 1100, large: false },
    { original: 1200, current: 1200, large: false },
    { original: 1200, current: 1201, large: true },
  ])(
    'reports large as $large when changing the army from $original to $current',
    ({ original, current, large }) => {
      const home = building(0, { privates: original });
      const session = new EditSession([home]);
      session.edit(0, 'privates', '0');
      session.edit(0, 'generals', String(current));
      expect(summarizeStock(session, home)).toMatchObject({
        initialArmy: original,
        army: current,
        large,
      });
    },
  );

  it('warns when several small rank increases together exceed the threshold', () => {
    const home = building(0);
    const session = new EditSession([home]);
    session.apply(0, ranks, 'set', '201');
    expect(summarizeStock(session, home)).toMatchObject({ army: 1005, large: true });
  });

  it.each(ranks)('withholds the army total and warning for an incomplete count of %s', (rank) => {
    const home = building(0);
    const session = new EditSession([home]);
    session.apply(0, ranks, 'set', '500');
    session.edit(0, rank, '');
    expect(summarizeStock(session, home)).toMatchObject({
      army: null,
      initialArmy: 24,
      large: false,
    });
  });

  it.each(['logs', 'boards', 'stones'] as const)(
    'isolates an invalid count of %s from other quantities',
    (item) => {
      const home = building(0);
      const session = new EditSession([home]);
      const original = summarizeStock(session, home);
      session.edit(0, item, '30001');
      expect(summarizeStock(session, home)).toEqual({ ...original, [item]: null });
    },
  );

  it('keeps imported counts above editor limits and sums ranks without truncation', () => {
    const home = building(0, { boards: 65535, generals: 65535 });
    const session = new EditSession([home]);
    expect(summarizeStock(session, home)).toMatchObject({
      boards: 65535,
      army: 65559,
      large: false,
    });
    session.edit(0, 'generals', '65534');
    expect(summarizeStock(session, home).army).toBeNull();
  });

  it('rejects a missing inventory without borrowing another building', () => {
    const session = new EditSession([building(0)]);
    expect(() => summarizeStock(session, building(7))).toThrow(RangeError);
  });
});
