/**
 * Notify views synchronously after a complete application command. Only the
 * publisher owns the signal. Readers receive an unsubscribe function instead.
 */
export class ChangeSignal {
  /** Active callbacks. Emission takes a snapshot so callbacks may unsubscribe safely. */
  private readonly listeners = new Set<() => void>();

  /**
   * Observe future commands without replaying the current state.
   * @param callback - Read the latest state directly from the publisher.
   * @returns A cleanup function that can safely be called more than once.
   */
  subscribe(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  /**
   * Take a snapshot before calling listeners. A view can unsubscribe and
   * subscribe again while rendering without receiving the same change twice.
   * @returns Nothing. Listeners run in the order they subscribed.
   */
  emit(): void {
    for (const listener of [...this.listeners]) listener();
  }
}
