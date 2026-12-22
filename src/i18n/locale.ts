import { createContext } from 'preact';
import { en } from './en';
import { cs } from './cs';
import { ru } from './ru';
import { uk } from './uk';
import { de } from './de';
import { pl } from './pl';
import { es } from './es';
import type { Dictionary } from './Dictionary';

/** Locale data is read at render time. Changes never invalidate editable drafts. */
export const dictionaries = { en, cs, ru, uk, de, pl, es } satisfies Record<string, Dictionary>;
/** Stable switcher order. Derive the supported codes from the registered catalogs. */
export const languages = Object.keys(dictionaries) as (keyof typeof dictionaries)[];
export const Locale = createContext<Dictionary>(en);
