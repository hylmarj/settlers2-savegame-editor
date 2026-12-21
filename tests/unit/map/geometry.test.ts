import { describe, expect, it } from '@jest/globals';
import { SaveGame } from '../../../src/core/SaveGame';
import { compassPosition, placeLabels } from '../../../src/map/layout';
import { flagPaths, roadPaths } from '../../../src/map/paths';
import { playerColor } from '../../../src/map/playerColor';
import { frame, makeProjection } from '../../../src/map/projection';
import type { Point } from '../../../src/model/Point';
import { createSave } from '../../fixtures/createSave';

const world = SaveGame.open(createSave()).world;

/**
 * Preserve exact grid coordinates while testing SVG path commands alone.
 * @param point - Unprojected world cell.
 * @returns The same world cell without projection or rounding.
 */
function identity(point: Point): Point {
  return point;
}

describe('Map projection', () => {
  it('centers a single headquarters without a road network', () => {
    const hq = world.buildings[0]!;
    const project = makeProjection({ ...world, buildings: [hq], flags: [], roads: [] });
    expect(project(hq)).toEqual({ x: frame.width / 2, y: frame.height / 2 });
  });

  it('staggers odd rows by half the width of one cell', () => {
    const project = makeProjection(world);
    const origin = project({ x: 0, y: 0 });
    const right = project({ x: 1, y: 0 });
    const below = project({ x: 0, y: 1 });
    expect(below.x).toBeCloseTo((origin.x + right.x) / 2);
    expect(below.y).toBeGreaterThan(origin.y);
  });

  it('fits a route even when it extends past every building and flag', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 95, y: 79 },
    ];
    const project = makeProjection({ ...world, roads: [{ owner: 0, points }] });
    for (const point of points.map(project)) {
      expect(point.x).toBeGreaterThan(0);
      expect(point.x).toBeLessThan(frame.width);
      expect(point.y).toBeGreaterThan(0);
      expect(point.y).toBeLessThan(frame.height);
    }
  });
});

describe('Transport paths', () => {
  it.each([
    { axis: 'horizontal', start: { x: 95, y: 10 }, end: { x: 0, y: 10 } },
    { axis: 'vertical', start: { x: 12, y: 0 }, end: { x: 12, y: 79 } },
  ])('breaks a path at the $axis seam and resumes at its opposite edge', ({ start, end }) => {
    const route = { owner: 0, points: [start, end, { x: end.x + 1, y: end.y }] };
    const path = roadPaths({ ...world, roads: [route] }, identity).get(0);
    expect(path?.match(/[ML]/g)).toEqual(['M', 'M', 'L']);
  });

  it('keeps disconnected roads separate when batching paths by owner', () => {
    const paths = roadPaths(world, identity);
    expect(paths.size).toBe(2);
    expect(paths.get(0)?.match(/M/g)).toHaveLength(2);
    expect(paths.get(1)?.match(/M/g)).toHaveLength(1);
  });

  it('draws a distinct dot for every flag including isolated ones', () => {
    const paths = flagPaths({ ...world, roads: [] }, identity);
    expect(paths.size).toBe(2);
    expect(paths.get(0)?.match(/h0.01/g)).toHaveLength(3);
    expect(paths.get(1)?.match(/h0.01/g)).toHaveLength(2);
  });

  it('keeps the first two player colors stable and gives unknown owners a fallback', () => {
    const palette = Array.from({ length: 8 }, (_, owner) => playerColor(owner));
    expect(new Set(palette).size).toBe(8);
    expect(palette.slice(0, 2)).toEqual(['#235da0', '#ab4230']);
    expect(palette).not.toContain(playerColor(8));
  });
});

describe('Numbered building markers', () => {
  it('preserves direct positioning for isolated buildings', () => {
    const anchors = [
      { x: 60, y: 40 },
      { x: 390, y: 200 },
    ];
    expect(placeLabels(anchors).map((label) => label.center)).toEqual(anchors);
  });

  it('moves the compass away from a nearby headquarters', () => {
    const positions = placeLabels([{ x: 25, y: 23 }]);
    expect(compassPosition(positions)).toEqual({ x: frame.width - 30, y: 30 });
  });

  it('omits decoration rather than covering buildings in the corners', () => {
    const positions = placeLabels(
      [22, frame.width - 22].flatMap((x) => [22, frame.height - 22].map((y) => ({ x, y }))),
    );
    expect(compassPosition(positions)).toBeUndefined();
  });

  it('keeps the last buildings near their part of a nearly full map', () => {
    const anchors = Array.from({ length: 200 }, (_, id) => ({
      x: 52 + (id % 20) * 16,
      y: 33 + Math.floor(id / 20) * 19,
    }));
    const labels = placeLabels(anchors);
    const distances = labels.map(({ anchor, center }) =>
      Math.hypot(anchor.x - center.x, anchor.y - center.y),
    );
    expect(Math.max(...distances)).toBeLessThan(100);
    expect(labels.at(-1)!.center.x).toBeGreaterThan(300);
  });

  it.each([2, 72, 73, 200])(
    'keeps %i collocated labels distinct, ordered and inside the drawing',
    (count) => {
      const anchors = Array.from({ length: count }, () => ({ x: 22, y: 22 }));
      const placed = placeLabels(anchors);
      expect(placed).toHaveLength(count);
      let minimumGap = Infinity;
      for (const [index, { center, radius, anchor }] of placed.entries()) {
        expect(anchor).toBe(anchors[index]);
        expect(
          Math.min(center.x, frame.width - center.x, center.y, frame.height - center.y),
        ).toBeGreaterThan(radius);
        for (const other of placed.slice(0, index)) {
          const gap = Math.hypot(center.x - other.center.x, center.y - other.center.y) - 2 * radius;
          minimumGap = Math.min(minimumGap, gap);
        }
      }
      expect(minimumGap).toBeGreaterThan(0);
    },
  );
});
