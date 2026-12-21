import { useLayoutEffect } from 'preact/hooks';

/**
 * Request a native browser warning before the user loses an edited file.
 * The browser chooses the message and may suppress it without prior interaction.
 * @param event - Cancelable top-level navigation request.
 * @returns Nothing. Older engines also inspect returnValue.
 */
function warn(event: BeforeUnloadEvent): void {
  event.preventDefault();
  event.returnValue = true;
}

/**
 * Attach the navigation warning only while a real document has pending edits.
 * Leaving the listener installed in a pristine tab can prevent back/forward caching.
 * @param pending - Whether the current edits lack an explicitly confirmed copy.
 * @returns Nothing. Preact removes the listener on cleanup.
 */
export function useUnloadGuard(pending: boolean): void {
  useLayoutEffect(() => {
    if (!pending) return;
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [pending]);
}
