import type { MilitaryBuilding } from './MilitaryBuilding';

/** Result of verifying military records independently of the storage index. */
export interface MilitaryImport {
  /** Only verified posts can be displayed or used as military write targets. */
  readonly military: readonly MilitaryBuilding[];
  /**
   * Absence means the complete list is known, including a verified empty list.
   * Partial lists contain at least one usable record. An unverified table
   * authorizes no military edits and cannot provide a reliable building count.
   */
  readonly militaryStatus?: 'partial' | 'unverified';
}
