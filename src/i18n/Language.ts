import type { dictionaries } from './locale';
/** Supported HTML language tags, with English as the initial locale. */
export type Language = keyof typeof dictionaries;
