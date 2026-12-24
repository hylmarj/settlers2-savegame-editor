import type { MilitaryBuilding } from './MilitaryBuilding';
import type { Building } from './Building';
import type { Flag } from './Flag';
import type { PlayerController } from './PlayerController';
import type { Road } from './Road';
/** Transport network and editable buildings in one save. */
export interface World {
  /** Number of grid columns before horizontal wrapping. */
  readonly width: number;
  /** Number of grid rows before vertical wrapping. */
  readonly height: number;
  /** Displayable transport flags, omitting unused records. */
  readonly flags: readonly Flag[];
  /** Drawable paths connecting flags on the map. */
  readonly roads: readonly Road[];
  /** Editable buildings identified by their storage records. */
  readonly buildings: readonly Building[];
  /** Military posts have their own identifier space and never supply warehouse stock. */
  readonly military?: readonly MilitaryBuilding[];
  /** Number of occupied inventory records excluded from editing. */
  readonly skipped: number;
  /** Lobby labels in slot order when the game stores names. */
  readonly names?: readonly string[];
  /** Controllers in lobby order, including null for free or locked seats. Gold has no lobby. */
  readonly controllers?: readonly (PlayerController | null)[];
}
