import type { SaveErrorCode } from '../core/SaveErrorCode';
import type { Selection } from '../files/FileSelection';
import type { TransferErrorCode } from '../files/TransferErrorCode';
import type { EditorDocument } from './EditorDocument';

/**
 * One screen at a time. Only an opened document can expose inventory or export
 * actions. Reuse the picker outcomes so a new recovery hint cannot accidentally
 * disappear between the file selector and the view.
 */
export type OpenState =
  | {
      /** No selection or document is active. */
      readonly kind: 'idle';
    }
  | {
      /** A file read or directory listing is pending. */
      readonly kind: 'loading';
    }
  | {
      /** Navigation and inventory editing are available. */
      readonly kind: 'document';
      /** The active example or decoded inventory. */
      readonly doc: EditorDocument;
    }
  | Exclude<Selection, { kind: 'single' }>
  | {
      /** The selected input could not be opened safely. */
      readonly kind: 'error';
      /** Error key translated by the view in its current language. */
      readonly code: SaveErrorCode | TransferErrorCode;
    };
