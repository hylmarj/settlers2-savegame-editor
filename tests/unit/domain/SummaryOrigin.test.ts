import { describe, expect, it } from '@jest/globals';
import { armyChange } from '../../../src/domain/armyChange';
import { EditSession } from '../../../src/domain/EditSession';
import { summarizeStock } from '../../../src/domain/summarizeStock';
import { building } from './fixtures';

describe('Inventory summary ownership', () => {
  it.each([
    { cache: 'cold', prime: false },
    { cache: 'warm', prime: true },
  ])('rejects a foreign building at the same slot with a $cache cache', ({ prime }) => {
    const home = building(3, { privates: 24 });
    const foreign = building(3, { privates: 700 });
    const session = new EditSession([home]);
    if (prime) expect(armyChange(session, [home])).toBe(0);

    expect(() => armyChange(session, [foreign])).toThrow(RangeError);
    expect(armyChange(session, [home])).toBe(0);
    expect(session.dirty).toBe(false);
  });

  it('distinguishes identical records opened from separate saves', () => {
    const home = building(3);
    const copy = building(3);
    const first = new EditSession([home]);
    const second = new EditSession([copy]);
    second.edit(3, 'generals', '4');

    expect(() => summarizeStock(first, copy)).toThrow(RangeError);
    expect(() => summarizeStock(second, home)).toThrow(RangeError);
    expect(armyChange(first, [home])).toBe(0);
    expect(armyChange(second, [copy])).toBe(4);
  });

  it('uses the captured baseline after the caller changes the supplied stock', () => {
    const home = building(3, { privates: 24 });
    const session = new EditSession([home]);
    Object.assign(home.stock, { privates: 700 });

    expect(armyChange(session, [home])).toBe(0);
    session.edit(3, 'generals', '1100');
    expect(summarizeStock(session, home)).toMatchObject({
      initialArmy: 24,
      army: 1124,
      large: true,
    });
    expect(armyChange(session, [home])).toBe(1100);
    session.undo();
    expect(armyChange(session, [home])).toBe(0);
  });

  it('shares one immutable baseline through edits, reset and undo', () => {
    const home = building(3);
    const session = new EditSession([home]);
    const baseline = session.originalStock(home);
    expect(baseline).not.toBe(home.stock);
    expect(Object.isFrozen(baseline)).toBe(true);

    session.edit(3, 'generals', '4');
    expect(session.originalStock(home)).toBe(baseline);
    session.reset(3);
    expect(session.originalStock(home)).toBe(baseline);
    session.undo();
    expect(session.originalStock(home)).toBe(baseline);
    expect(baseline.generals).toBe(0);
    expect(session.value(3, 'generals')).toBe(4);
  });

  it('rejects a known building whose slot was changed to another active slot', () => {
    const first = building(3);
    const second = building(7, { generals: 900 });
    const session = new EditSession([first, second]);
    Object.assign(first, { id: second.id });

    expect(() => summarizeStock(session, first)).toThrow(RangeError);
    expect(armyChange(session, [second])).toBe(0);
  });

  it('checks remaining building identities after an incomplete rank', () => {
    const first = building(3);
    const second = building(7);
    const session = new EditSession([first, second]);
    session.edit(3, 'generals', '');

    expect(() => armyChange(session, [first, building(7)])).toThrow(RangeError);
    expect(() => armyChange(session, [first, building(8)])).toThrow(RangeError);
    expect(armyChange(session, [first, second])).toBeNull();
  });
});
