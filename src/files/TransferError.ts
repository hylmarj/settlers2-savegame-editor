import type { TransferErrorCode } from './TransferErrorCode';

/**
 * A browser file operation failed before or after processing the game data.
 * The UI translates the code and never displays system paths from the cause.
 */
export class TransferError extends Error {
  /**
   * Preserve the original browser exception for debugging when available.
   * @param code - Operation or precondition that failed.
   * @param cause - Browser failure, if the operation reached the browser.
   * @example throw new TransferError('size');
   */
  constructor(
    readonly code: TransferErrorCode,
    cause?: unknown,
  ) {
    super(code, { cause });
    this.name = 'TransferError';
  }
}
