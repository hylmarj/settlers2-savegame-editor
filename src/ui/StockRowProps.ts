import type { Building } from '../model/Building';
import type { StockKey } from '../model/StockKey';
import type { EditorProps } from './EditorProps';

/** Immutable row state allows other rows to skip rendering on each keystroke. */
export interface StockRowProps extends EditorProps {
  /** Imported store, including its original quantities and reservations. */
  readonly building: Building;
  /** Selected stock key shared by every row in the comparison. */
  readonly item: StockKey;
  /** Validated count, or null until the player fixes an invalid draft. */
  readonly value: number | null;
  /** Exact input, including a temporarily empty field or leading zeros. */
  readonly text: string;
  /** Return to search when restoring the imported quantity removes this row. */
  readonly onRestoreHidden: (() => void) | undefined;
}
