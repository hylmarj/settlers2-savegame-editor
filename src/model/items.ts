import { sections } from './sections';

/** Inventory keys in display order. The save format has a gap before soldiers. */
export const goods = Object.freeze(Object.values(sections).flat());
/** Soldiers from the lowest to highest rank. */
export const ranks = ['privates', 'corporals', 'sergeants', 'officers', 'generals'] as const;
/** Keys that can be changed without touching workers or special units. */
export const itemIds = [...goods, ...ranks] as const;
