/** Snapshot of a drop, including the folder flag needed to require slot selection. */
export interface FileDrop {
  /** Handles captured before the browser closes access to the drop payload. */
  readonly files: readonly File[];
  /** True when a directory was dropped and the user still needs to choose a slot. */
  readonly folder: boolean;
}
