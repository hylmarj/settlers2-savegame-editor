/** Synthetic transport records. Tuple fields follow fixture data, independently of production types. */
export interface FixturePlan {
  /** Grid coordinates and player index, with null for an unused flag. */
  readonly flags: readonly (readonly [x: number, y: number, owner: number] | null)[];
  /** Flag indices and intermediate points, with null for a missing road. */
  readonly roads: readonly (
    readonly [from: number, to: number, steps: readonly (readonly [x: number, y: number])[]] | null
  )[];
  /** Number of allocated structure records, including holes. */
  readonly structureCount: number;
  /** Number of allocated inventory records, including holes. */
  readonly inventoryCount: number;
  /** Bidirectional links with the initial quantities used by the browser tests. */
  readonly storage: readonly (readonly [
    id: number,
    building: number,
    type: number,
    owner: number,
    flag: number,
    logs: number,
    boards: number,
    stones: number,
    privates: number,
    generals: number,
  ])[];
}
