import { createContext } from 'preact';
import { en } from './en';
import { cs } from './cs';
import { ru } from './ru';
import { uk } from './uk';
import { de } from './de';
import { pl } from './pl';
import { es } from './es';
import { fr } from './fr';
import type { Language } from './Language';
import type { Dictionary } from './Dictionary';
export { languages } from './Language';

/** Locale data is read at render time. Changes never invalidate editable drafts. */
export const dictionaries = { en, cs, ru, uk, de, pl, es, fr } satisfies Record<
  Language,
  Dictionary
>;
export const Locale = createContext<Dictionary>(en);
