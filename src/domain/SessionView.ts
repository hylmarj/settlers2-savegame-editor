import type { EditSession } from './EditSession';

/**
 * Read-only access to the open drafts. Application commands own mutations
 * so a view cannot bypass the document's change notifications.
 */
export type SessionView = Pick<
  EditSession,
  | 'originalStock'
  | 'text'
  | 'value'
  | 'canUndo'
  | 'dirty'
  | 'military'
  | 'entries'
  | 'preview'
  | 'entriesFor'
  | 'minimumAmount'
>;
