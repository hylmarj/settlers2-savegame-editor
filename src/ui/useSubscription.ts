import { useLayoutEffect, useState } from 'preact/hooks';
import type { EditorDocument } from '../app/EditorDocument';
import type { OpenController } from '../app/OpenController';

/**
 * Refresh the view on every published state, including the loading and
 * completion stages of an import. Replacing the source detaches the old listener.
 * @param source - Open coordinator or a single editable document.
 * @returns Nothing. Preact disposes of the listener on unmount.
 * @example useSubscription(doc);
 */
export function useSubscription(source: EditorDocument | OpenController): void {
  const [, advance] = useState(0);
  useLayoutEffect(() => source.subscribe(() => advance((version) => version + 1)), [source]);
}
