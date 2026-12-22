import { useLayoutEffect, useState } from 'preact/hooks';
import type { OpenController } from '../app/OpenController';

/**
 * Accept file drags anywhere, including over a field. Do not hijack text drops.
 * The view owns the highlight. Only the controller may replace the open file.
 * @param controller - Stable import coordinator for the lifetime of the app.
 * @returns Whether to paint the full-window target.
 */
export function useDrop(controller: OpenController): boolean {
  const [active, setActive] = useState(false);
  // A drop is a one-shot event. Register before the first paint so a file
  // released over the initial screen cannot slip past the document listeners.
  useLayoutEffect(() => {
    /**
     * Handle files before the browser can open them as a new document.
     * @param event - Browser drag, which may contain text instead of files.
     * @returns Nothing. Accepted drags activate the drop indicator.
     */
    function over(event: DragEvent): void {
      if (!event.dataTransfer?.types.includes('Files')) return;
      event.preventDefault();
      setActive(true);
    }
    /**
     * Clear the visual target when the pointer leaves the document.
     * @param event - Leave event whose destination can still be inside the page.
     * @returns Nothing. Only a departure from the page hides the indicator.
     */
    function leave(event: DragEvent): void {
      if (!event.relatedTarget) setActive(false);
    }
    /**
     * Pass browser file handles to the same coordinator as the pickers.
     * @param event - Drop with handles that must be captured in this event turn.
     * @returns Nothing. The controller publishes its result asynchronously.
     */
    function receive(event: DragEvent): void {
      setActive(false);
      if (!event.dataTransfer?.types.includes('Files')) return;
      event.preventDefault();
      void controller.drop(event.dataTransfer);
    }
    document.addEventListener('dragover', over);
    document.addEventListener('dragleave', leave);
    document.addEventListener('drop', receive);
    return () => {
      document.removeEventListener('dragover', over);
      document.removeEventListener('dragleave', leave);
      document.removeEventListener('drop', receive);
    };
  }, [controller]);
  return active;
}
