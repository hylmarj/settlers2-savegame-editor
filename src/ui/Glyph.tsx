/** Stroke paths share a 24 unit coordinate system and inherit the button color. */
const paths = {
  open: 'M12 16V3m-5 5 5-5 5 5M4 13v6q0 2 2 2h12q2 0 2-2v-6',
  folder: 'M2 18V6q0-2 2-2h5l3 3h7q2 0 2 2v2M2 18l3-7h17l-3 9H4q-2 0-2-2Z',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  lock: 'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2Zm1 0V7a5 5 0 0 1 10 0v3m-5 5v2',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  back: 'M9 5 3 11l6 6M4 11h10q7 0 7 9',
  down: 'M12 3v13m-5-5 5 5 5-5M4 16v3q0 2 2 2h12q2 0 2-2v-3',
  check: 'm4 12 5 5L20 6',
  close: 'm5 5 14 14m0-14L5 19',
  map: 'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2V5Zm6-2v15m6-12v15',
  file: 'M14 2H5v20h14V7l-5-5v5h5M9 12h6m-6 4h6',
};
/**
 * Render one decorative symbol. Adjacent text supplies its accessible name.
 * @param props - Name of an action in the local path set.
 * @returns A resolution-independent, non-interactive icon.
 * @example <Glyph name="open" />
 */
export function Glyph({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      class="glyph"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.85"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
