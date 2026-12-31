import type { PostBatchPreview } from '../domain/PostBatchPreview';
import type { EditorProps } from './EditorProps';

/** Keep the disclosure in charge of the receipt when the input fields unmount. */
export interface PostBatchFormProps extends EditorProps {
  /** Confirm the immutable proposal that was visible when the button was pressed. */
  readonly onApply: (plan: PostBatchPreview) => void;
}
