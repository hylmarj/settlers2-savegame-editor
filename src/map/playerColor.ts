/** Editor palette. The save does not reliably identify the in-game display colors. */
const colors = [
  '#235da0',
  '#ab4230',
  '#805914',
  '#744286',
  '#0e6f67',
  '#943761',
  '#51672c',
  '#56586b',
] as const;

/**
 * Keep each player's marker, flag and owner chip consistent across views.
 * @param owner - Zero-based player index in the save.
 * @returns A high contrast CSS color, or neutral slate for an unrecognized owner.
 * @example playerColor(1) // '#ab4230'
 */
export function playerColor(owner: number): string {
  return colors[owner] ?? '#49545e';
}
