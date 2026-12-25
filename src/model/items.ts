import { sections } from './sections';

/** Base goods in display order. Physical offsets belong to the save codecs. */
export const goods = Object.freeze(Object.values(sections).flat());
/** Soldiers from the lowest to highest rank. */
export const ranks = ['privates', 'corporals', 'sergeants', 'officers', 'generals'] as const;
/** Keys that can be changed without touching workers or special units. */
export const itemIds = [...goods, ...ranks] as const;
