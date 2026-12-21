import { SaveError } from '../core/SaveError';
import { SaveGame } from '../core/SaveGame';
import type { FileDrop } from '../files/FileDrop';
import { selectFiles } from '../files/selection';
import { droppedFiles, readSave } from '../files/transfer';
import { TransferError } from '../files/TransferError';
import { ChangeSignal } from './ChangeSignal';
import { demoWorld } from './Demo';
import { EditorDocument } from './EditorDocument';
import type { OpenState } from './OpenState';

/**
 * Own the active document and serialize publication of asynchronous reads.
 * File access can finish after a different slot has already been opened.
 * Each loading state has a distinct identity, so only its owner can publish
 * a result. Cancel, demo and later imports all invalidate previous reads.
 *
 * @example
 * const controller = new OpenController(confirmDiscard);
 * const stop = controller.subscribe(render);
 * await controller.open([file], false);
 * if (controller.state.kind === 'document') show(controller.state.doc);
 * stop();
 */
export class OpenController {
  /** Screen transitions. An import can publish both loading and a final result. */
  private readonly signal = new ChangeSignal();
  /** Active screen. Each loading object identifies the only read allowed to publish. */
  private current: OpenState = { kind: 'idle' };

  /**
   * Connect a view without importing browser dialogs or translated messages.
   * @param confirmDiscard - Return true to discard unsaved changes.
   */
  constructor(private readonly confirmDiscard: () => boolean) {}

  /**
   * Observe screen transitions. Subscribe to the opened document separately
   * for edits that leave the same screen active.
   * @param callback - Read state after the current transition is complete.
   * @returns A cleanup function that stops subsequent notifications.
   */
  subscribe(callback: () => void): () => void {
    return this.signal.subscribe(callback);
  }

  /**
   * Inspect the most recent screen. Re-read this property after each refresh.
   * @returns The current state, including its document only when ready.
   */
  get state(): OpenState {
    return this.current;
  }

  /**
   * Open explicit files, folder contents or one candidate from a previous choice.
   * @param files - File handles selected by the user, in any order.
   * @param folder - True when the handles came from a folder picker.
   * @returns A promise that settles after completion, refusal or supersession.
   */
  open(files: readonly File[], folder: boolean): Promise<void> {
    return this.load(() => ({ files: [...files], folder }));
  }

  /**
   * Capture the native drop before the first asynchronous pause.
   * @param data - Live data transfer supplied by the drop listener.
   * @returns A promise that settles after the directory or file selection ends.
   */
  drop(data: DataTransfer): Promise<void> {
    return this.load(() => droppedFiles(data));
  }

  /**
   * Start a fresh example without a backing save or download name.
   * @returns Nothing. Declining a discard leaves the current document intact.
   */
  demo(): void {
    if (this.canReplace())
      this.publish({ kind: 'document', doc: EditorDocument.demo(demoWorld()) });
  }

  /**
   * Close the current screen, including an outstanding file or directory read.
   * @returns Nothing. Repeated cancellation while idle has no effect.
   */
  cancel(): void {
    if (this.current.kind !== 'idle' && this.canReplace()) this.publish({ kind: 'idle' });
  }

  /**
   * Ask once before losing a pending edit, before requesting any input bytes.
   * @returns True when the document is clean, absent or explicitly discarded.
   */
  private canReplace(): boolean {
    return this.current.kind !== 'document' || !this.current.doc.unsaved || this.confirmDiscard();
  }

  /**
   * Replace the entire state to prevent stale inventory in the next view.
   * @param state - A complete screen, with no fields from the previous one.
   * @returns Nothing. Subscribers can read the new state immediately.
   */
  private publish(state: OpenState): void {
    this.current = state;
    this.signal.emit();
  }

  /**
   * Apply the same selection and error handling to picks and drops. Stale
   * operations stop before reading bytes or decoding a superseded buffer.
   * @param capture - Synchronous snapshot or a pending folder enumeration.
   * @returns A settled operation. Failures are exposed as localizable codes.
   */
  private async load(capture: () => FileDrop | Promise<FileDrop>): Promise<void> {
    if (!this.canReplace()) return;
    const loading = { kind: 'loading' } as const;
    this.publish(loading);
    let next: OpenState;
    try {
      const { files, folder } = await capture();
      if (this.current !== loading) return;
      const selection = selectFiles(files, folder);
      if (selection.kind === 'single') {
        const bytes = await readSave(selection.file);
        if (this.current !== loading) return;
        const game = SaveGame.open(bytes);
        next = { kind: 'document', doc: EditorDocument.fromGame(game, selection.file.name) };
      } else {
        next = selection;
      }
    } catch (error) {
      if (this.current !== loading) return;
      const code =
        error instanceof SaveError || error instanceof TransferError ? error.code : 'read';
      next = { kind: 'error', code };
    }
    this.publish(next);
  }
}
