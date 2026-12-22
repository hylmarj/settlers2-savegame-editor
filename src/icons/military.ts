import { blade } from './equipment';

/**
 * Compose a shield and a sword. In addition to color, the number of engraved
 * marks encodes the rank for players who cannot distinguish all five colors.
 *
 * @param level - Rank from one for a private to five for a general.
 * @param rim - Metal color of the outer shield.
 * @param field - Dark half of the enamel.
 * @param gleam - Lit half of the enamel.
 * @param crest - The heraldic device unique to this rank.
 * @returns SVG elements in the same grid as the other inventory artwork.
 * @example
 * insignia(1, '#c7773c', '#784129', '#ae6041', 'M11 13h8v2h-8z')
 */
function insignia(level: number, rim: string, field: string, gleam: string, crest: string): string {
  const ticks = Array.from(
    { length: level },
    (_, i) => `M${14.25 - (level - 1) * 1.25 + 2.5 * i} 10h1.5v1.5h-1.5z`,
  ).join('');
  return (
    blade +
    `
    <path fill="#302832" d="M7 9l8-3 8 3v7l-3 4-5 3-5-3-3-4z"/>
    <path fill="${rim}" d="M8 9l7-2 7 2v7l-3 4-4 2-4-2-3-4z"/>
    <path fill="#fff2c7" d="M8 9l7-2v2l-5 1v6l-1 1-1-2z"/>
    <path fill="${field}" d="M9 10l6-2 6 2v5l-2 4-4 2-5-4z"/>
    <path fill="${gleam}" d="M9 10l6-2v13l-5-4z"/>
    <path fill="#fff3c0" d="${ticks}"/>
    <path fill="#fbd054" d="${crest}"/>`
  );
}

/** Five distinct heraldic devices from a plain bar to a crown. */
export const military = {
  privates: insignia(1, '#c7773c', '#784129', '#ae6041', 'M11 14h8v2h-8z'),
  corporals: insignia(2, '#b4c4cf', '#364456', '#526a7c', 'M11 13l4 2 4-2v2l-4 3-4-3z'),
  sergeants: insignia(
    3,
    '#e1b45c',
    '#1d5247',
    '#2f805c',
    'M11 12l4 2 4-2v2l-4 2-4-2zm1 4 3 1 3-1v2l-3 1-3-1z',
  ),
  officers: insignia(
    4,
    '#ffb43b',
    '#173d76',
    '#2d6eb4',
    'M15 12l1 2h3l-2 2 1 3-3-2-3 2 1-3-2-2h3z',
  ),
  generals: insignia(
    5,
    '#ffbd31',
    '#8d202d',
    '#ca3639',
    'M10 13l3 2 2-3 2 3 3-2-2 5h-6zM13 19h4v1h-4z',
  ),
};
