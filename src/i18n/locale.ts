import { createContext } from 'preact';
import { en } from './en';
import { cs } from './cs';
import type { Dictionary } from './Dictionary';

/** Locale data is read at render time. Changes never invalidate editable drafts. */
export const dictionaries = { en, cs };
export const Locale = createContext<Dictionary>(en);
