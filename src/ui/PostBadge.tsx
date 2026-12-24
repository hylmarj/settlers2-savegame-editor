import type { PostType } from '../model/MilitaryBuilding';

/** Two wide buildings, a lookout with an overhanging gallery and a fortified keep.
 * These original silhouettes stay distinct in a small directory row.
 * @param props - Building category. The adjacent heading supplies its name.
 * @returns Decorative illustration in the same palette as the map.
 */
export function PostBadge({ type }: { type: PostType }) {
  const tower = type === 'watchtower';
  const keep = type === 'fortress';
  const wide = type === 'barracks';
  return (
    <svg class="post-badge" viewBox="0 0 56 52" aria-hidden="true">
      <ellipse cx="28" cy="45" rx="26" ry="5" fill="#d0bc83" />
      <path d="M29 22V3h14l-4 4 4 4H29" fill="#b34b30" stroke="#573a24" stroke-width="1.6" />
      <g stroke="#573d26" stroke-width="1.7" stroke-linejoin="round">
        {keep ? (
          <>
            <path fill="#eed79c" d="M6 45V16h5v5h5v-5h5v11h14V16h5v5h5v-5h5v29Z" />
            <path fill="#a5895e" d="M9 33h9V23H9Zm29 0h9V23h-9Z" />
            <path fill="#d7ae6a" d="M18 45V27h20v18" />
          </>
        ) : tower ? (
          <>
            <path fill="#e1c287" d="M17 45l3-23h16l3 23Z" />
            <path fill="#a67a47" d="M13 16h30v11H13Z" />
            <path fill="#255347" d="M9 17 28 7l19 10Z" />
            <path stroke="#fff1cd" d="M19 19v5m6-5v5m6-5v5m6-5v5" />
          </>
        ) : (
          <g transform={wide ? 'translate(0 7) scale(1 .84)' : 'translate(6 0) scale(.8 1)'}>
            <path fill="#f3d9a1" d="M7 45V24h42v21Z" />
            <path fill="#a34c29" d="m3 26 9-13h32l9 13Z" />
            <path fill="#457364" d="M12 30h6v7h-6Zm26 0h6v7h-6Z" />
          </g>
        )}
        <path d="M23 45v-8a5 5 0 0 1 10 0v8Z" fill="#65432c" />
        <path d="M5 45h46" />
      </g>
    </svg>
  );
}
