import type { ComponentChildren } from 'preact';
import type { World } from '../model/World';
import type { Building } from '../model/Building';

import type { OwnedPoint } from '../model/OwnedPoint';

/** Both address spaces use the same staggered coordinates and owner palette. */
export type MapSite = OwnedPoint & { readonly id: number };
export type MapWorld<T extends MapSite = MapSite> = Omit<World, 'buildings'> & {
  readonly buildings: readonly T[];
};

/** The caller supplies translations and the same building order as the list. */
export interface RoadMapProps<T extends MapSite = Building> {
  /** Immutable transport network in the order used to number the directory. */
  readonly world: MapWorld<T>;
  /** Building ID, independent of the marker's display number. */
  readonly selected: number;
  /** Localized name of the road map for assistive technology. */
  readonly label: string;
  /** Action label for enlarging the current area of the map. */
  readonly zoomIn: string;
  /** Action label for reducing the magnification by one step. */
  readonly zoomOut: string;
  /** Action label for fitting the whole network into the viewport. */
  readonly zoomReset: string;
  /** Optional navigation for keyboard users before the first focusable marker. */
  readonly children?: ComponentChildren;
  /** Describe the target for both the tooltip and assistive technology. */
  readonly describe: (building: T) => string;
  /** Select a building by its original ID, including any gaps. */
  readonly onSelect: (id: number) => void;
}
