import { isRttr } from '../rttr/Container';
import { RttrSave } from '../rttr/RttrSave';
import type { EditableSave } from './EditableSave';
import { SaveGame } from './SaveGame';

/** Dispatch by magic bytes. Neither a filename nor a failed parser selects a fallback.
 * @param bytes - The entire candidate from the shared file picker or drop target.
 * @returns An isolated document for the verified format.
 * @example const game = openSave(new Uint8Array(await file.arrayBuffer()));
 */
export function openSave(bytes: Uint8Array): EditableSave {
  return isRttr(bytes) ? new RttrSave(bytes) : SaveGame.open(bytes);
}
