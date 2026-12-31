/** A map reference and a human-readable measure, never the private writer command.
 * Restricted posts have no validated result and must not imply a known quantity. */
export type PostBatchRow = {
  /** Stable military address, independent of the current selection. */
  readonly id: number;
  /** One-based marker on the filtered map before applying the narrower batch scope. */
  readonly marker: number;
} & (
  | { readonly status: 'restricted' }
  | {
      /** Distinguish posts already at the target from those that need an edit. */
      readonly status: 'changed' | 'unchanged';
      /** Quantity or policy when the preview was requested. */
      readonly before: number | boolean;
      /** Corresponding value after applying the validated command. */
      readonly after: number | boolean;
    }
);
