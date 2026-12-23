import type { Dictionary } from './Dictionary';

const formats = new Map<string, Intl.NumberFormat>();

/**
 * Format a read-only count using the current language. The editable input
 * retains its original string, including partial and invalid quantities.
 * @param dictionary - Active catalog containing the BCP 47 locale tag.
 * @param value - Quantity, total or editor limit.
 * @returns Grouped decimal text for display.
 * @example count(en, 30000) // '30,000'
 */
export function count(dictionary: Dictionary, value: number): string {
  const locale = dictionary.locale;
  let format = formats.get(locale);
  if (!format) {
    format = new Intl.NumberFormat(locale);
    formats.set(locale, format);
  }
  return format.format(value);
}

/**
 * Fill numeric slots in translated copy. A translator may reorder slots.
 * Catalog tests require each name to occur equally often in every language.
 * @param dictionary - Language used for decimal grouping.
 * @param template - Catalog entry containing named numeric placeholders.
 * @param values - Counts indexed by their placeholder names.
 * @returns Plain text with localized numbers.
 * @throws RangeError when a required count is missing.
 * @example numbers(en, en.whole, {minimum: 0, limit: 9999})
 */
export function numbers(
  dictionary: Dictionary,
  template: string,
  values: Readonly<Record<string, number>>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = values[name];
    if (typeof value !== 'number') throw new RangeError('Missing numeric value for ' + name);
    return count(dictionary, value);
  });
}
