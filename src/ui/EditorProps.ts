import type { EditorDocument } from '../app/EditorDocument';

/** Shared props for panels that operate on one document. */
export interface EditorProps {
  /** View of the current draft and the commands that may change it. */
  readonly doc: EditorDocument;
}
