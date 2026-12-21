/**
 * The result of inspecting names before reading any candidate. The picker
 * passes one explicitly chosen file back through the same classification.
 */
export type Selection =
  | {
      /** A single inventory can be decoded without further input. */
      readonly kind: 'single';
      /** Original handle, including the exact basename used by the player. */
      readonly file: File;
    }
  | {
      /** Directory input or ambiguous names require a choice. */
      readonly kind: 'choose';
      /** Candidate inventories in slot order, with renamed copies retained. */
      readonly files: readonly File[];
    }
  | {
      /** No supported inventory name was present. */
      readonly kind: 'missing';
      /** DOS inventory names inferred from companion files, if available. */
      readonly expected: readonly string[];
      /** Message key used to explain how to locate a usable file. */
      readonly reason: 'zip' | 'messages' | 'related' | 'unknown';
    };
