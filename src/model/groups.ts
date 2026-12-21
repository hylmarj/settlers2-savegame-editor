import { goods, ranks } from './items';
import { sections } from './sections';

/** Group membership is shared by the batch selector and the inventory panels. */
export const groups = { all: goods, army: ranks, ...sections } as const;
