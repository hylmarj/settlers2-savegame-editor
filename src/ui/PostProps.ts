import type { MilitaryBuilding } from '../model/MilitaryBuilding';
import type { EditorProps } from './EditorProps';

/** A resolved selection. Empty filters do not mount a detail panel. */
export interface PostProps extends EditorProps {
  /** Selected post with this session's changes applied. */
  readonly post: MilitaryBuilding;
}
