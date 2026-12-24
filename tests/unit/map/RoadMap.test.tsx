/** @jest-environment jsdom */
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, within } from '@testing-library/preact';
import { SaveGame } from '../../../src/core/SaveGame';
import { RoadMap } from '../../../src/map/RoadMap';
import type { RoadMapProps } from '../../../src/map/RoadMapProps';
import type { Building } from '../../../src/model/Building';
import { createSave } from '../../fixtures/createSave';

const world = SaveGame.open(createSave()).world;

/**
 * Mount a multi-player position with a gap between the storage IDs.
 * @param overrides - Replacements for one or more controlled properties.
 * @returns The map queries and the callback recording owner-independent selections.
 */
function setup(overrides: Partial<Omit<RoadMapProps, 'onSelect'>> = {}) {
  const onSelect = jest.fn<(id: number) => void>();
  const props: RoadMapProps = {
    world,
    label: 'Roads',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    zoomReset: 'Fit all buildings',
    selected: 0,
    describe: (b) => 'Record ' + b.id,
    onSelect,
    ...overrides,
  };
  return { ...render(<RoadMap {...props} />), props, onSelect };
}

describe('Road map', () => {
  it.each(['click', 'Enter', ' '])('selects the original storage ID on %j', (method) => {
    const { getByRole, onSelect } = setup();
    const marker = getByRole('button', { name: '3 · Record 3' });
    expect(marker.getAttribute('tabindex')).toBe('0');
    if (method === 'click') fireEvent.click(marker);
    else fireEvent.keyDown(marker, { key: method });
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(3);
  });

  it.each([
    { key: 'Tab', repeat: false },
    { key: 'Enter', repeat: true },
  ])('ignores a key event with key $key and repeat $repeat', (event) => {
    const { getByTestId, onSelect } = setup();
    fireEvent.keyDown(getByTestId('marker-3'), event);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('updates translated labels and selection without replacing the road layer', () => {
    const { getByRole, props, rerender } = setup();
    const path = getByRole('group', { name: 'Roads' }).querySelector('path');
    rerender(
      <RoadMap
        {...props}
        selected={4}
        label="Cesty"
        describe={(building) => 'Záznam ' + building.id}
      />,
    );
    const map = getByRole('group', { name: 'Cesty' });
    expect(map.querySelector('path')).toBe(path);
    const pin = getByRole('button', { name: '4 · Záznam 4', pressed: true });
    expect(pin.querySelector('title')?.textContent).toBe('4 · Záznam 4');
    expect(getByRole('button', { name: '1 · Záznam 0', pressed: false })).toBeDefined();
  });

  it('follows the caller order when the list groups buildings by owner', () => {
    const reordered = [...world.buildings].reverse();
    const { getByRole } = setup({ world: { ...world, buildings: reordered } });
    const buttons = within(getByRole('group')).getAllByRole('button');
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual([
      '1 · Record 5',
      '2 · Record 4',
      '3 · Record 3',
      '4 · Record 1',
      '5 · Record 0',
    ]);
    expect(buttons.map((b) => b.querySelector('text')?.textContent)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
    ]);
  });

  it('links displaced labels back to the original position on a crowded map', () => {
    const buildings = Array.from({ length: 101 }, (_, id): Building => ({
      ...world.buildings[0]!,
      id,
    }));
    const { getByRole } = setup({ world: { ...world, buildings } });
    const map = getByRole('group');
    expect(map.querySelectorAll('line').length).toBeGreaterThanOrEqual(100);
    expect(map.querySelectorAll('[role=button]')).toHaveLength(101);
  });
});

/**
 * Model the browser dimensions jsdom cannot measure. Two boundary flags place
 * the first building in the exact center of a 416 by 240 pixel viewport.
 * @returns Map queries, controls and scroll offsets for testing native panning.
 */
function zoomFixture() {
  const buildings = [
    { ...world.buildings[0]!, x: 40, y: 40 },
    { ...world.buildings[1]!, x: 52, y: 40 },
    { ...world.buildings[2]!, x: 60, y: 70 },
  ];
  const flags = [{ x: 20, y: 10, owner: 0 }];
  const view = setup({ world: { ...world, flags, roads: [], buildings } });
  const panel = view.getByTestId('map-viewport');
  const svg = view.getByRole('group');
  /**
   * Read the SVG sizing command instead of relying on browser layout in jsdom.
   * @returns The scale factor used by both simulated scroll dimensions.
   */
  const scale = () => parseFloat(svg.style.width) / 100;
  Object.defineProperties(panel, {
    clientWidth: { configurable: true, value: 416 },
    clientHeight: { configurable: true, value: 240 },
    scrollWidth: { get: () => panel.clientWidth * scale() },
    scrollHeight: { get: () => panel.clientHeight * scale() },
  });
  return { ...view, panel, svg, plus: view.getByTestId('zoom-in') };
}

describe('Map magnification', () => {
  it('keeps the selection centered and restores a complete view after zooming', () => {
    const { getByRole, panel, svg, plus } = zoomFixture();
    const minus = getByRole('button', { name: 'Zoom out' });
    const fit = getByRole('button', { name: 'Fit all buildings' });
    expect(minus).toMatchObject({ disabled: true });
    expect(fit).toMatchObject({ disabled: true });
    expect(panel.hasAttribute('tabindex')).toBe(false);
    for (const percent of [200, 300, 400]) {
      fireEvent.click(plus);
      expect(getByRole('status').textContent).toBe(percent + '%');
      expect(svg.style.width).toBe(percent + '%');
      expect(panel.scrollLeft).toBe((panel.scrollWidth - panel.clientWidth) / 2);
      expect(panel.scrollTop).toBe((panel.scrollHeight - panel.clientHeight) / 2);
    }
    expect(panel.tabIndex).toBe(0);
    expect(plus).toMatchObject({ disabled: true });
    fireEvent.click(minus);
    expect(svg.style.width).toBe('300%');
    fireEvent.click(fit);
    expect(svg.style.width).toBe('100%');
    expect(panel).toMatchObject({ scrollLeft: 0, scrollTop: 0 });
    expect(plus).toMatchObject({ disabled: false });
  });

  it('brings a zoomed pin back into view when its panel shrinks', () => {
    const { panel, plus } = zoomFixture();
    for (let step = 0; step < 3; step++) fireEvent.click(plus);
    expect(panel).toMatchObject({ scrollLeft: 624, scrollTop: 360 });
    Object.defineProperties(panel, {
      clientWidth: { value: 208 },
      clientHeight: { value: 120 },
    });
    fireEvent.resize(window);
    expect(panel).toMatchObject({ scrollLeft: 312, scrollTop: 180 });
  });

  it('zooms towards the selected marker when the outer ring just touches the viewport edge', () => {
    const { panel, plus } = zoomFixture();
    fireEvent.click(plus);
    // At 200% this marker has an outer radius of 33.35 CSS pixels. Scroll
    // positions are whole pixels, so the final fraction should remain visible.
    panel.scrollLeft = 33;
    fireEvent.click(plus);
    expect(panel.scrollLeft).toBe(416);
  });

  it('keeps the explored corner in view after panning away from the selection', () => {
    const { panel, plus } = zoomFixture();
    fireEvent.click(plus);
    panel.scrollLeft = 0;
    panel.scrollTop = 0;
    fireEvent.click(plus);
    expect(panel.scrollLeft).toBe(104);
    expect(panel.scrollTop).toBe(60);
  });

  it('reveals an offscreen building without moving the map for an already visible neighbor', () => {
    const { props, rerender, panel, plus } = zoomFixture();
    fireEvent.click(plus);
    rerender(<RoadMap {...props} selected={1} />);
    expect(panel).toMatchObject({ scrollLeft: 208, scrollTop: 120 });
    rerender(<RoadMap {...props} selected={3} />);
    expect(panel.scrollTop).toBeGreaterThan(120);
  });

  it('translates the controls while preserving the scale and the selected storage ID', () => {
    const { props, rerender, getByRole, onSelect, plus, svg } = zoomFixture();
    fireEvent.click(plus);
    rerender(<RoadMap {...props} zoomIn="Přiblížit" zoomOut="Oddálit" zoomReset="Celá mapa" />);
    for (const name of ['Přiblížit', 'Oddálit', 'Celá mapa']) {
      expect(getByRole('button', { name }).title).toBe(name);
    }
    expect(svg.style.width).toBe('200%');
    fireEvent.click(getByRole('button', { name: '2 · Record 1' }));
    expect(onSelect).toHaveBeenCalledWith(1);
  });

  it('reuses all two hundred marker descriptions during zoom and unrelated edits', () => {
    const buildings = Array.from({ length: 200 }, (_, id) => ({ ...world.buildings[0]!, id }));
    const describeMarker = jest.fn((building: Building) => 'Marker ' + building.id);
    const { getByTestId, props, rerender } = setup({
      world: { ...world, buildings },
      describe: describeMarker,
    });
    expect(describeMarker).toHaveBeenCalledTimes(200);
    describeMarker.mockClear();
    fireEvent.click(getByTestId('zoom-in'));
    rerender(<RoadMap {...props} />);
    expect(describeMarker).not.toHaveBeenCalled();
    expect(getByTestId('marker-199').querySelector('text')?.textContent).toBe('200');
    expect(getByTestId('marker-199').getAttribute('aria-label')).toBe('200 · Marker 199');
  });
});
