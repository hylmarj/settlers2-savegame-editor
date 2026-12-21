/**
 * Follow a visible selection across layout changes, including changes to just
 * the containing panel. Scrolling away intentionally suspends this behavior
 * until the selection is visible again or the caller selects another item.
 * @param view - Scrollable map or building list after its initial alignment.
 * @param visible - Whether the current selection fits inside the local view.
 * @param reveal - Restore the selection without moving the surrounding page.
 * @returns Cleanup for the scroll listener and the active resize mechanism.
 */
export function observeViewport(
  view: HTMLElement,
  visible: () => boolean,
  reveal: () => void,
): () => void {
  let width = view.clientWidth;
  let height = view.clientHeight;
  let following = visible();

  /**
   * Ignore scroll offsets clamped by the browser during a size change.
   * @returns Nothing. Only scrolling in a stable layout changes the follow mode.
   */
  function trackScroll(): void {
    if (width === view.clientWidth && height === view.clientHeight) following = visible();
  }

  /**
   * Ignore the observer's initial delivery and redundant window resize events.
   * @returns Nothing. Updates the local dimensions before any corrective scroll.
   */
  function resize(): void {
    if (width === view.clientWidth && height === view.clientHeight) return;
    width = view.clientWidth;
    height = view.clientHeight;
    if (following) reveal();
  }

  view.addEventListener('scroll', trackScroll);
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
  if (observer) observer.observe(view);
  else window.addEventListener('resize', resize);
  return () => {
    view.removeEventListener('scroll', trackScroll);
    if (observer) observer.disconnect();
    else window.removeEventListener('resize', resize);
  };
}
