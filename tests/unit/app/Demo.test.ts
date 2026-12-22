import { describe, expect, it } from '@jest/globals';
import { demoWorld } from '../../../src/app/Demo';
import { SaveGame } from '../../../src/core/SaveGame';
import { createSave } from '../../fixtures/createSave';

describe('demoWorld', () => {
  const world = demoWorld();

  it('reproduces the synthetic fixture inventories without embedding a binary save', () => {
    const fixture = SaveGame.open(createSave()).world;
    expect(world.buildings).toEqual(fixture.buildings);
    expect(world.width).toBe(fixture.width);
    expect(world.height).toBe(fixture.height);
    expect(world.skipped).toBe(0);
  });

  it('creates independent networks and inventories on each open', () => {
    const other = demoWorld();
    expect(other).toEqual(world);
    expect(other.flags).not.toBe(world.flags);
    expect(other.roads).not.toBe(world.roads);
    expect(other.buildings[0]?.stock).not.toBe(world.buildings[0]?.stock);
  });

  it.each(world.buildings)(
    'places a matching entrance flag next to building $id',
    ({ owner, x, y }) => {
      const entrance = { owner, x: x + (y % 2), y: y + 1 };
      expect(world.flags).toContainEqual(entrance);
    },
  );

  it('deduplicates road junctions and keeps every point within the map', () => {
    const coordinates = new Set(world.flags.map(({ owner, x, y }) => [owner, x, y].join('/')));
    expect(coordinates.size).toBe(world.flags.length);
    for (const flag of world.flags) {
      expect(flag.x).toBeGreaterThanOrEqual(0);
      expect(flag.x).toBeLessThan(world.width);
      expect(flag.y).toBeGreaterThanOrEqual(0);
      expect(flag.y).toBeLessThan(world.height);
    }
    for (const { owner, points } of world.roads) {
      expect(points.length).toBeGreaterThan(1);
      for (const point of points)
        expect(coordinates.has([owner, point.x, point.y].join('/'))).toBe(true);
    }
  });
});
