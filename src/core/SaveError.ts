import type { SaveErrorCode } from './SaveErrorCode';

/** A format or validation failure. The UI translates the code at render time. */
export class SaveError extends Error {
  /**
   * Create a domain error without exposing any bytes or filenames.
   * @param code - The reason for refusing to open or export the position.
   * @example throw new SaveError('truncated');
   */
  constructor(readonly code: SaveErrorCode) {
    super(code);
    this.name = 'SaveError';
  }
}
