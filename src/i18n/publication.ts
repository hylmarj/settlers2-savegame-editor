import type { Language } from './Language';

/** Shared by the browser and the static publisher. No save data enters these URLs. */
export const website = 'https://hylmarj.github.io/settlers2-savegame-editor/';
export const repository = 'https://github.com/hylmarj/settlers2-savegame-editor';
export const download = repository + '/releases/latest';

/**
 * Resolve a language relative to the project root, which differs between Pages and local preview.
 * @param code - Registered language code. English owns the root and has no duplicate /en/ page.
 * @returns A relative directory with a trailing slash, or an empty string for English.
 * @example directory('de') // 'de/'
 */
export function directory(code: Language): string {
  return code === 'en' ? '' : code + '/';
}
