import type { PostProps } from './PostProps';
import type { RankChoice } from './RankChoice';

/** Only the pending row may confirm. The recruit button stays visible but
 * disabled until a rank has been chosen for the vacant place. */
export interface RankFieldProps extends PostProps {
  /** Confirmed rank or -1 for a free place. */
  readonly rank: number;
  /** Position in the displayed roster before confirmation. */
  readonly slot: number;
  /** Pending choice for this row only. */
  readonly choice: RankChoice | undefined;
  /** Stage a choice in the view, without changing history. */
  readonly select: (choice: RankChoice) => void;
  /** Revert the local choice and focus its menu. */
  readonly cancel: () => void;
  /** Submit the latest valid choice as one document command. */
  readonly confirm: () => void;
}
