/**
 * Goods in visual order. A section controls the inventory view and the
 * matching bulk option. Binary offsets belong exclusively to the codec.
 */
export const sections = {
  building: ['logs', 'boards', 'stones'],
  food: ['pigs', 'grain', 'flour', 'fish', 'ham', 'bread', 'water', 'beer'],
  mining: ['coal', 'ironOre', 'gold', 'iron', 'coins'],
  tools: [
    'tongs',
    'axes',
    'saws',
    'pickaxes',
    'hammers',
    'shovels',
    'crucibles',
    'rods',
    'scythes',
    'cleavers',
    'rollingPins',
    'bows',
  ],
  equipment: ['swords', 'shields', 'boats'],
} as const;
