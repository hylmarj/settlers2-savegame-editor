import { describe, expect, it } from '@jest/globals';
import { BuildingIndex } from '../../../src/app/BuildingIndex';
import { demoWorld } from '../../../src/app/Demo';
import { cs } from '../../../src/i18n/cs';
import { en } from '../../../src/i18n/en';

describe('BuildingIndex', () => {
  const example = demoWorld();
  const index = new BuildingIndex(example);

  it('orders buildings by player without reordering the source save', () => {
    expect(index.owners).toEqual([0, 1]);
    expect(index.world.buildings.map((b) => b.id)).toEqual([0, 3, 4, 1, 5]);
    expect(example.buildings.map((b) => b.id)).toEqual([0, 1, 3, 4, 5]);
    expect(index.world.roads).toBe(example.roads);
    expect(index.world.flags).toBe(example.flags);
    expect(Object.isFrozen(index.world.buildings)).toBe(true);
  });

  it.each([
    { owner: 0, ids: [0, 3, 4] },
    { owner: 1, ids: [1, 5] },
    { owner: 7, ids: [] },
  ])('lists the buildings of owner $owner in map order', ({ owner, ids }) => {
    expect(index.forOwner(owner).map((b) => b.id)).toEqual(ids);
  });

  it.each([
    { id: 0, number: 1, title: 'Headquarters', czech: 'Velitelství' },
    { id: 1, number: 4, title: 'Headquarters', czech: 'Velitelství' },
    { id: 3, number: 2, title: 'Warehouse 1', czech: 'Sklad 1' },
    { id: 4, number: 3, title: 'Warehouse 2', czech: 'Sklad 2' },
    { id: 5, number: 5, title: 'Harbor 1', czech: 'Přístav 1' },
  ])('links storage id $id to marker $number in both languages', ({ id, number, title, czech }) => {
    expect(index.number(id)).toBe(number);
    expect(index.get(id)).toBe(index.world.buildings[number - 1]);
    expect(index.title(id, en)).toBe(title);
    expect(index.title(id, cs)).toBe(czech);
  });

  it('puts a late headquarters first and restarts numbering for each owner and kind', () => {
    const depot = index.get(3);
    const reordered = new BuildingIndex({
      ...example,
      buildings: [
        { ...depot, owner: 3, id: 8 },
        { ...index.get(0), id: 9 },
        { ...depot, id: 7 },
        { ...index.get(5), owner: 0 },
        depot,
      ],
    });
    expect(reordered.owners).toEqual([0, 3]);
    expect(reordered.world.buildings.map((b) => b.id)).toEqual([9, 3, 5, 7, 8]);
    expect(reordered.title(7, en)).toBe('Warehouse 2');
    expect(reordered.title(8, en)).toBe('Warehouse 1');
    expect(reordered.ownerLabel(3, en)).toBe('Player 4 · Opponent');
  });

  it.each([
    {
      id: 0,
      english: 'Player 1 · You · Headquarters (14, 30)',
      czech: 'Hráč 1 · Ty · Velitelství (14, 30)',
    },
    {
      id: 5,
      english: 'Player 2 · Opponent · Harbor 1 (62, 42)',
      czech: 'Hráč 2 · Soupeř · Přístav 1 (62, 42)',
    },
  ])('updates every part of the accessible label for record $id', ({ id, english, czech }) => {
    expect(index.description(id, en)).toBe(english);
    expect(index.description(id, cs)).toBe(czech);
    expect(index.description(id, en)).toBe(english);
  });

  it('rejects duplicate storage ids before displaying ambiguous numbers', () => {
    const buildings = [...example.buildings, index.get(0)];
    expect(() => new BuildingIndex({ ...example, buildings })).toThrow(RangeError);
  });

  it.each([2, -1, 200])('rejects missing storage id %i instead of selecting a nearby row', (id) => {
    expect(() => index.get(id)).toThrow(RangeError);
  });
});
