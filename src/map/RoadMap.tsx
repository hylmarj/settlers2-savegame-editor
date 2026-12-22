import type { JSX } from 'preact';
import { useMemo } from 'preact/hooks';
import type { Building } from '../model/Building';
import type { World } from '../model/World';
import type { LabelPosition } from './LabelPosition';
import type { RoadMapProps } from './RoadMapProps';
import { compassPosition, placeLabels } from './layout';
import { flagPaths, roadPaths } from './paths';
import { playerColor } from './playerColor';
import { frame, makeProjection } from './projection';
import { maximumZoom, useMapZoom } from './useMapZoom';

/**
 * Prepare the network and leader lines once per world. Their geometry is
 * independent of inventory edits, the active language and magnification.
 * @param world - An immutable view ordered exactly like the inventory list.
 * @returns A reusable SVG layer and a marker position for every building.
 */
function drawNetwork(world: World) {
  const project = makeProjection(world);
  const positions = placeLabels(world.buildings.map(project));
  const compass = compassPosition(positions);
  const roads = roadPaths(world, project);
  const flags = flagPaths(world, project);
  const layer = (
    <g
      aria-hidden="true"
      fill="none"
      stroke-linecap="round"
      stroke-linejoin="round"
      pointer-events="none"
    >
      {compass && (
        <g class="s2-compass" transform={`translate(${compass.x} ${compass.y})`}>
          <circle r="14" stroke-width="0.8" />
          <path d="M-11-11 0-5 11-11 5 0 11 11 0 5-11 11-5 0Z" stroke-width="0.8" />
          <path d="M0-21 4-4 18 0 4 4 0 18-4 4-18 0-4-4Z" fill="#fcf5dd" />
          <path
            d="M0 0V-21L4-4Z M0 0H18L4 4Z M0 0V18L-4 4Z M0 0H-18L-4-4Z"
            fill="currentColor"
            stroke="none"
          />
          <circle r="2" fill="#daa551" />
        </g>
      )}
      {Array.from(roads, ([owner, d]) => (
        <g key={owner}>
          <path d={d} stroke="#fff9de" stroke-width="3.1" opacity=".8" />
          <path d={d} stroke={playerColor(owner)} stroke-width="1.55" opacity=".58" />
        </g>
      ))}
      {Array.from(flags, ([owner, d]) => (
        <path key={owner} d={d} stroke={playerColor(owner)} stroke-width="3.45" opacity=".8" />
      ))}
      {positions.map(
        ({ anchor, center }, index) =>
          anchor !== center && (
            <g key={index} stroke="#40311d">
              <line
                x1={anchor.x}
                x2={center.x}
                y1={anchor.y}
                y2={center.y}
                stroke-dasharray="2 2"
              />
              <circle cx={anchor.x} cy={anchor.y} r="2.1" fill="#ffe1a4" />
            </g>
          ),
      )}
    </g>
  );
  return { layer, positions };
}

/**
 * Render one keyboard-operable label. The selection callback receives the
 * stable storage ID even when a gap in the file changes the displayed number.
 * @param props - Selection, localized descriptions and navigation callback.
 * @param building - The original storage record represented by this button.
 * @param number - One-based ordinal shown beside this building in the list.
 * @param position - Label center and size in SVG units.
 * @returns A focusable group whose accessible name and tooltip start with the visible number.
 */
function marker(
  props: RoadMapProps,
  building: Building,
  number: number,
  position: LabelPosition,
): JSX.Element {
  const { center, radius } = position;
  const title = number + ' · ' + props.describe(building);
  const scale = radius / 12;
  return (
    <g
      class="s2-pin"
      role="button"
      tabIndex={0}
      key={building.id}
      transform={`translate(${center.x} ${center.y}) scale(${scale})`}
      data-testid={`marker-${building.id}`}
      aria-pressed={props.selected === building.id}
      aria-label={title}
      onClick={() => props.onSelect(building.id)}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        if (!event.repeat) props.onSelect(building.id);
      }}
    >
      <title>{title}</title>
      <circle r="14.8" class="s2-rim" />
      <circle r="12" stroke="#fff9e6" fill={playerColor(building.owner)} stroke-width="1.7" />
      <text y="0.35em" text-anchor="middle" fill="#fff" font-size={number < 100 ? 12.5 : 9.5}>
        {number}
      </text>
    </g>
  );
}

/** Local vector paths use a 24 unit square and inherit the button color. */
const zoomIcons = {
  'zoom-in': 'M5 12h14M12 5v14',
  'zoom-out': 'M5 12h14',
  'zoom-reset': 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M10 10h4v4h-4z',
};

/**
 * Pair each zoom action with a localized tooltip and keyboard-accessible name.
 * @param id - Stable control key shared with the SVG path and browser tests.
 * @param name - Action in the currently selected language.
 * @param disabled - Whether the action would leave the scale unchanged.
 * @param run - Command applied once for each click or keyboard activation.
 * @returns A native button with a decorative icon.
 */
function zoomButton(
  id: keyof typeof zoomIcons,
  name: string,
  disabled: boolean,
  run: () => void,
): JSX.Element {
  return (
    <button
      type="button"
      data-testid={id}
      title={name}
      aria-label={name}
      disabled={disabled}
      onClick={run}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d={zoomIcons[id]} />
      </svg>
    </button>
  );
}

/**
 * Display storage buildings, roads and flags from a decoded game. Layout uses
 * the supplied list order so clicking a number always selects the matching row.
 * The SVG grows inside a fixed viewport. Reuse its contents while zooming and
 * while unrelated inventory edits leave the selection and descriptions intact.
 * @param props - World, selected storage ID, labels and navigation callback.
 * @returns A zoomable map with a localized toolbar and individual marker buttons.
 * @example
 * ```tsx
 * <RoadMap world={world} selected={id} onSelect={select} label={labels.map}
 *   zoomIn={labels.zoomIn} zoomOut={labels.zoomOut} zoomReset={labels.zoomReset}
 *   describe={nameFor} />
 * ```
 */
export function RoadMap(props: RoadMapProps): JSX.Element {
  const { world, label, selected, describe, onSelect } = props;
  const drawing = useMemo(() => drawNetwork(world), [world]);
  const active = world.buildings.findIndex((building) => building.id === selected);
  const { viewport, scale, zoomTo } = useMapZoom(drawing.positions[active]!);
  const pins = useMemo(
    () => (
      <g>
        {world.buildings.map((building, index) =>
          marker(props, building, index + 1, drawing.positions[index]!),
        )}
      </g>
    ),
    [world, drawing, selected, describe, onSelect],
  );

  return (
    <div class="s2-map">
      <div class="s2-viewer">
        <div class="s2-map-tools">
          {zoomButton('zoom-in', props.zoomIn, scale === maximumZoom, () => zoomTo(scale + 1))}
          <output aria-live="polite">{scale * 100}%</output>
          {zoomButton('zoom-out', props.zoomOut, scale === 1, () => zoomTo(scale - 1))}
          {zoomButton('zoom-reset', props.zoomReset, scale === 1, () => zoomTo(1))}
        </div>
        {props.children}
        <div
          ref={viewport}
          class="s2-map-scroll"
          data-testid="map-viewport"
          role="region"
          aria-label={label}
          tabIndex={scale > 1 ? 0 : undefined}
        >
          <svg
            class="s2-road-map"
            style={{ width: scale * 100 + '%', '--s2-scale': scale }}
            viewBox={`0 0 ${frame.width} ${frame.height}`}
            role="group"
            aria-label={label}
          >
            {drawing.layer}
            {pins}
          </svg>
        </div>
      </div>
    </div>
  );
}
