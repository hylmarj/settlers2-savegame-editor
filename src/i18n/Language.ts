/** Stable picker and website order. English also owns the unprefixed website path. */
export const languages = ['en', 'cs', 'ru', 'uk', 'de', 'pl', 'es', 'fr'] as const;

/** Supported HTML language tags, with English as the initial locale. */
export type Language = (typeof languages)[number];
