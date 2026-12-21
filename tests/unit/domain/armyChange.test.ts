import { describe, expect, it } from '@jest/globals';
import { armyChange } from '../../../src/domain/armyChange';
import { EditSession } from '../../../src/domain/EditSession';
import { ranks } from '../../../src/model/items';
import { building } from './fixtures';

describe('Net soldier count', () => {
  it('offsets departures and promotions against arrivals across a single owner', () => {
    const warehouses = [building(3), building(7)];
    const session = new EditSession(warehouses);
    session.edit(3, 'privates', '0');
    session.edit(7, 'officers', '24');
    expect(armyChange(session, warehouses)).toBe(0);
    session.edit(7, 'boards', '');
    session.edit(7, 'generals', '10');
    expect(armyChange(session, warehouses)).toBe(10);
    session.undo();
    expect(armyChange(session, warehouses)).toBe(0);
  });

  it.each(ranks)('withholds partial totals when %s is unfinished in a second store', (rank) => {
    const warehouses = [building(3), building(7)];
    const session = new EditSession(warehouses);
    session.edit(3, 'privates', '2000');
    session.edit(7, rank, '');
    expect(armyChange(session, warehouses)).toBeNull();
    session.undo();
    expect(armyChange(session, warehouses)).toBe(1976);
  });

  it('sums losses larger than a single unsigned word without truncation', () => {
    const warehouses = [building(3, { generals: 65535 }), building(7, { generals: 65535 })];
    const session = new EditSession(warehouses);
    for (const warehouse of warehouses) session.edit(warehouse.id, 'generals', '1');
    expect(armyChange(session, warehouses)).toBe(-131068);
  });

  it('rejects a building missing from the source session', () => {
    const session = new EditSession([building(3)]);
    expect(() => armyChange(session, [building(7)])).toThrow(RangeError);
  });
});
