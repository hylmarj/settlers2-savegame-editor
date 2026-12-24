import type { Dictionary } from '../i18n/Dictionary';
import type { Building } from '../model/Building';
import type { World } from '../model/World';

/**
 * Group by player and put headquarters first. Other buildings keep the
 * relative order of their storage records even if the input was shuffled.
 *
 * @param left - First building to compare.
 * @param right - Second building to compare.
 * @returns A negative value if the first building should appear earlier.
 */
function compareBuildings(left: Building, right: Building): number {
  return (
    left.owner - right.owner ||
    Number(right.type === 'hq') - Number(left.type === 'hq') ||
    left.id - right.id
  );
}

/**
 * Stable bridge between sparse storage ids and the numbers on the road map.
 *
 * The index caches positions, ordinals and owner groups. Text is formatted on demand so
 * changing the language cannot leave stale labels in menus or tooltips.
 *
 * @example
 * const index = new BuildingIndex(game.world);
 * const marker = index.number(3);
 * const caption = index.description(3, en);
 */
export class BuildingIndex {
  /** World in presentation order. The input array remains in file order. */
  readonly world: World;
  /** Zero-based player ids with at least one editable building. */
  readonly owners: readonly number[];
  /** Unique human lobby slot, including players who have lost their last building. */
  readonly soleHuman: number | undefined;

  /** One-based map number for each storage slot, across all owners. */
  private readonly markers = new Map<number, number>();
  /** One-based number within the same owner and building type, keyed by slot. */
  private readonly ordinals = new Map<number, number>();
  /** Buildings grouped by owner in the same order as the map markers. */
  private readonly groups = new Map<number, readonly Building[]>();

  /**
   * Build constant-time lookups for the player filter, review panel and map.
   *
   * @param world - A decoded world or the synthetic example.
   * @throws RangeError if a storage record occurs more than once.
   */
  constructor(world: World) {
    // Filtering the occupied seats would renumber owners after a free or locked slot.
    const controllers = world.controllers ?? [];
    const human = controllers.indexOf('human');
    this.soleHuman = human >= 0 && human === controllers.lastIndexOf('human') ? human : undefined;
    const buildings = [...world.buildings].sort(compareBuildings);
    const groups = new Map<number, Building[]>();
    const counters = new Map<string, number>();
    for (const [position, building] of buildings.entries()) {
      const { id, owner, type } = building;
      if (this.markers.has(id)) throw new RangeError('Duplicate storage record');
      this.markers.set(id, position + 1);
      const group = groups.get(owner) ?? [];
      group.push(building);
      groups.set(owner, group);
      const key = owner + '/' + type;
      const ordinal = (counters.get(key) ?? 0) + 1;
      counters.set(key, ordinal);
      this.ordinals.set(id, ordinal);
    }
    for (const [owner, group] of groups) this.groups.set(owner, Object.freeze(group));
    this.owners = Object.freeze([...groups.keys()]);
    this.world = Object.freeze({ ...world, buildings: Object.freeze(buildings) });
  }

  /**
   * List one player's buildings in the same order used by the map.
   * @param owner - Zero-based player number as stored in the save.
   * @returns The selected group or an empty list for an absent player.
   */
  forOwner(owner: number): readonly Building[] {
    return this.groups.get(owner) ?? [];
  }

  /**
   * Find a building by its stable inventory address.
   * @param id - Storage record number, independent of the displayed marker.
   * @returns The verified building from the imported world.
   * @throws RangeError for a missing or inactive storage record.
   */
  get(id: number): Building {
    return this.world.buildings[this.number(id) - 1]!;
  }

  /**
   * Convert an inventory address to a visible map number.
   * @param id - Storage record number from the imported save.
   * @returns A one-based marker position shared by the map and list.
   * @throws RangeError for a missing or inactive storage record.
   */
  number(id: number): number {
    const marker = this.markers.get(id);
    if (marker === undefined) throw new RangeError('Unknown storage record');
    return marker;
  }

  /**
   * Distinguish buildings of each type per player. A single headquarters
   * keeps its familiar unnumbered title. As headquarters sort first within
   * an owner group, the second row tells us whether to number every HQ.
   * @param id - Stable storage record number.
   * @param t - Active translation catalog.
   * @returns A localized building name, such as Warehouse 2.
   * @throws RangeError for a missing or inactive storage record.
   */
  title(id: number, t: Dictionary): string {
    const { type, owner } = this.get(id);
    if (type === 'hq' && this.forOwner(owner)[1]?.type !== 'hq') return t.hq;
    return t[type] + ' ' + this.ordinals.get(id);
  }

  /**
   * Show the original slot number even when a lobby name is blank or shared.
   * Only Gold uses a fixed slot convention for the local player.
   * @param owner - Zero-based player id.
   * @param t - Active translation catalog.
   * @returns A numbered label with the lobby name when known or the Gold role.
   */
  ownerLabel(owner: number, t: Dictionary): string {
    const label = t.player + ' ' + (owner + 1);
    if (!this.world.names) return label + ' · ' + (owner === 0 ? t.you : t.opponent);
    const name = this.world.names[owner]?.trim();
    return name ? label + ' · ' + name : label;
  }

  /**
   * Identify an exact building even when two warehouses have identical stock.
   * @param id - Stable storage record number.
   * @param t - Active translation catalog, shared by all parts of the label.
   * @returns A complete accessible name with player, role, title and coordinates.
   * @throws RangeError for a missing or inactive storage record.
   */
  description(id: number, t: Dictionary): string {
    const { owner, x, y } = this.get(id);
    return this.ownerLabel(owner, t) + ' · ' + this.title(id, t) + ' (' + x + ', ' + y + ')';
  }
}
