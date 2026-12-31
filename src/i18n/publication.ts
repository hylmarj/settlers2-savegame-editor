import type { Language } from './Language';

/** Shared by the browser and the static publisher. No save data enters these URLs. */
export const website = 'https://hylmarj.github.io/settlers2-savegame-editor/';
export const repository = 'https://github.com/hylmarj/settlers2-savegame-editor';
/** A Pages rollback does not change the default offline release. */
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

/**
 * Name the shared guide image. The English PNG also illustrates the README.
 * Other languages use JPEG to limit the size of the source archive.
 * @param language - Language visible in the screenshot.
 * @param screen - Step shown in the illustrated guide.
 * @returns File name inside the shared images directory.
 * @example illustration('fr', 'editor') // 'editor-fr.jpg'
 */
export function illustration(
  language: Language,
  screen: 'welcome' | 'editor' | 'finder' | 'rttr' | 'military',
): string {
  return language === 'en' ? screen + '.png' : screen + '-' + language + '.jpg';
}
