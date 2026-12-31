import type { EditableSave } from '../core/EditableSave';
import { inventoryLabels } from '../i18n/inventoryLabels';
import type { Language } from '../i18n/Language';
import { dictionaries, languages } from '../i18n/locale';
import { stockAliases } from '../i18n/stockAliases';
import type { StockKey } from '../model/StockKey';

/**
 * Accept decomposed accents, plain keyboards and common apostrophe variants.
 * Polish stroke letters and German sharp s need explicit substitutions.
 * @param text - Display label or literal query, never a regular expression.
 * @returns Lowercase searchable text with normalized word spacing.
 */
function fold(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\p{M}'\u2019\u02bc]/gu, '')
    .replace(/ł/g, 'l')
    .replace(/ß/g, 'ss')
    .trim()
    .replace(/\s+/gu, ' ');
}

// The map is bounded by the shipped catalogs. Never retain user queries or save data.
const names = new Map<string, string>();

/**
 * Fold a translated label once across keystrokes and language switches.
 * @param label - Edition-specific item name from a bundled catalog.
 * @returns Cached text in the same form as the search term.
 */
function foldedLabel(label: string): string {
  const cached = names.get(label);
  if (cached) return cached;
  const name = fold(label);
  names.set(label, name);
  return name;
}

/**
 * Prefer exact names to prefixes and prefixes to inner matches. Very short
 * fragments inside foreign words can yield surprising results, such as
 * English stonemasons when looking for Czech maso.
 * @param name - Folded name in one of the supported languages.
 * @param term - Nonempty folded query.
 * @param active - Whether this is the current editor language.
 * @returns An ordinal quality tier, or infinity if the name does not match.
 */
function quality(name: string, term: string, active: boolean): number {
  if (name === term) return 0;
  if (name.startsWith(term)) return 1;
  if (name.includes(' ' + term) || name.includes('(' + term)) return 2;
  return active && name.includes(term) ? 3 : Infinity;
}

/**
 * Look up items by their displayed game names. Only the supplied keys can
 * appear, so disabled production chains cannot be selected through a synonym.
 * Each quality tier has room for every language. The active language wins
 * ties, then English, then the remaining dictionaries in picker order.
 * @param language - Active editor language.
 * @param edition - Detected save format, including its vocabulary overrides.
 * @param items - Available stock keys in the preferred browsing order.
 * @param query - User input, including a partial name or an exact alias.
 * @returns Matching keys in relevance order, or the original list for a blank query.
 * @example findStockItems('cs', 'gold', ['stones', 'boards'], 'prkno') // ['boards']
 */
export function findStockItems(
  language: Language,
  edition: EditableSave['edition'],
  items: readonly StockKey[],
  query: string,
): readonly StockKey[] {
  const term = fold(query);
  if (!term) return items;
  const alias = stockAliases.get(term);
  const locales = new Set<Language>([language, 'en', ...languages]);
  const catalogs = Array.from(locales, (locale) => ({
    labels: inventoryLabels(dictionaries[locale], edition),
    locale,
  }));
  const fallback = 4 * catalogs.length;
  const matches = items
    .map((item) => {
      if (item === alias) return { item, score: 0 };
      const scores = catalogs.map(({ labels, locale }, index) => {
        const tier = quality(foldedLabel(labels[item]), term, locale === language);
        if (tier > 0 && locale !== language && locale !== 'en') {
          return term.length >= 3 && Number.isFinite(tier) ? fallback + index : Infinity;
        }
        return tier * catalogs.length + index;
      });
      return { item, score: Math.min(...scores) };
    })
    .filter(({ score }) => score < Infinity)
    .sort((a, b) => a.score - b.score);
  // Only suggest partial foreign names when neither primary language matched.
  const primary = matches.filter(({ score }) => score < fallback);
  return (primary.length ? primary : matches).map(({ item }) => item);
}
