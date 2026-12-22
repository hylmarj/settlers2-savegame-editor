import type { EditorPage } from './EditorPage';

/** Fixture dependencies requested lazily by the Playwright runner. */
export interface EditorFixtures {
  /** Browser at the import screen, with uncaught exception tracking enabled. */
  editor: EditorPage;
  /** Browser with one clean save loaded and no edits. */
  loaded: EditorPage;
  /** Navigate directly to the release artifact without a web server. */
  localFile: boolean;
}
