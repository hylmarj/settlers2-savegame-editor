import type { EditorProps } from './EditorProps';

/** Download controls use the review's advisory without scanning inventories again. */
export interface ExportPanelProps extends EditorProps {
  /** Localized heading advisory, or null when no player exceeds the threshold. */
  readonly armyWarning: string | null;
}
