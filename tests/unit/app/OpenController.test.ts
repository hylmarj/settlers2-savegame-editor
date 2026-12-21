import { describe, expect, it, jest } from '@jest/globals';
import { OpenController } from '../../../src/app/OpenController';
import type { OpenState } from '../../../src/app/OpenState';
import { SaveGame } from '../../../src/core/SaveGame';
import { createSave } from '../../fixtures/createSave';
import { child, drop, folder, pickedFile } from '../files/browserFixtures';
import { captureDownloads } from './documentFixtures';

/**
 * Record the state seen by each refresh and control the answer to any prompt.
 * @returns A controller with independent transition and confirmation histories.
 */
function setup() {
  const confirm = jest.fn(() => false);
  const screens: OpenState['kind'][] = [];
  const controller = new OpenController(confirm);
  controller.subscribe(() => screens.push(controller.state.kind));
  return { controller, confirm, screens };
}

/**
 * Supply a real File containing an independently generated save.
 * @param name - On-disk name, which may be an alias or downloaded copy.
 * @returns A fresh inventory the production decoder can read.
 */
function save(name = 'TRANS900.DAT'): File {
  return new File([createSave().slice()], name);
}

/**
 * Require a ready document so tests can inspect its typed properties.
 * @param controller - Controller whose most recent request should have succeeded.
 * @returns The actual document held by the controller.
 * @throws Error if the controller is on any other screen.
 */
function opened(controller: OpenController) {
  const state = controller.state;
  if (state.kind !== 'document') throw new Error('Expected document, received ' + state.kind);
  return state.doc;
}

/**
 * Hold a read until the test finishes a competing action. Waiting for the
 * positive start signal avoids relying on timers or counting microtasks.
 * @param fails - Whether to simulate a disk error after the read resumes.
 * @returns A file, a signal that the browser requested its bytes and a release callback.
 */
function heldRead(fails: boolean) {
  const file = save();
  const read = file.arrayBuffer.bind(file);
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const started = new Promise<void>((ready) => {
    jest.spyOn(file, 'arrayBuffer').mockImplementation(async () => {
      ready();
      await gate;
      if (fails) throw new DOMException('Volume disconnected');
      return read();
    });
  });
  return { file, started, release };
}

describe('OpenController', () => {
  it('notifies active listeners once per transition and honors repeated cleanup', () => {
    const { controller, screens } = setup();
    const listener = jest.fn();
    const stop = controller.subscribe(listener);
    controller.demo();
    stop();
    stop();
    controller.cancel();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(screens).toEqual(['document', 'idle']);
  });

  it('starts idle and skips redundant refreshes on cancellation', () => {
    const { controller, screens } = setup();
    controller.cancel();
    expect(controller.state).toEqual({ kind: 'idle' });
    expect(screens).toEqual([]);
  });

  it.each(['S900', 'TRANS900.DAT', 'trans900-upraveno (2).dat'])(
    'preserves %s as the source name and derives a separate DOS export target',
    async (name) => {
      const { controller, screens, confirm } = setup();
      const request = controller.open([save(name)], false);
      expect(controller.state).toEqual({ kind: 'loading' });
      await request;
      const doc = opened(controller);
      expect(doc.sourceName).toBe(name);
      expect(doc.exportName).toBe('TRANS900.DAT');
      expect(doc.index.world.buildings).toHaveLength(5);
      expect(screens).toEqual(['loading', 'document']);
      expect(confirm).not.toHaveBeenCalled();
    },
  );

  it('keeps the built-in example separate from a real file and every earlier example', async () => {
    const { controller, screens } = setup();
    await controller.open([save()], false);
    controller.demo();
    const first = opened(controller);
    expect(first.sourceName).toBe('');
    expect(first.exportName).toBe('');
    expect(first.isDemo).toBe(true);
    controller.demo();
    expect(opened(controller)).not.toBe(first);
    controller.cancel();
    expect(screens).toEqual(['loading', 'document', 'document', 'document', 'idle']);
  });

  it('discards the previous document before asking for the matching inventory', async () => {
    const { controller, screens } = setup();
    controller.demo();
    await controller.open([pickedFile('MAILS907.DAT')], false);
    expect(controller.state).toEqual({
      kind: 'missing',
      reason: 'messages',
      expected: ['TRANS907.DAT'],
    });
    expect(screens).toEqual(['document', 'loading', 'missing']);
  });

  it('waits for an explicit slot choice before reading a folder', async () => {
    const { controller, screens } = setup();
    const file = save('S908');
    const read = jest.spyOn(file, 'arrayBuffer');
    await controller.open([file], true);
    expect(controller.state).toEqual({ kind: 'choose', files: [file] });
    expect(read).not.toHaveBeenCalled();
    await controller.open([file], false);
    expect(read).toHaveBeenCalledTimes(1);
    expect(opened(controller).exportName).toBe('TRANS908.DAT');
    expect(screens).toEqual(['loading', 'choose', 'loading', 'document']);
  });

  it('captures dropped files before the browser clears the drag data store', async () => {
    const { controller } = setup();
    const files = [save('S904')];
    const request = controller.drop(drop([], files));
    files.length = 0;
    await request;
    expect(opened(controller).exportName).toBe('TRANS904.DAT');
  });

  it('routes a dropped directory with a single save through the chooser', async () => {
    const { controller } = setup();
    await controller.drop(drop([folder([child('S902').entry])]));
    expect(controller.state).toMatchObject({ kind: 'choose', files: [{ name: 'S902' }] });
  });

  it.each([
    ['empty file', drop([], [pickedFile('TRANS900.DAT')]), 'size'],
    ['malformed data', drop([], [new File([new Uint8Array(9000)], 'S900')]), 'format'],
    ['multiple directories', drop([folder(), folder()]), 'folders'],
    ['denied folder', drop([folder(new DOMException('Permission denied'))]), 'read'],
  ] as const)('reports a localized error code for %s and permits retry', async (_, data, code) => {
    const { controller, screens } = setup();
    controller.demo();
    await controller.drop(data);
    expect(controller.state).toEqual({ kind: 'error', code });
    await controller.open([save()], false);
    expect(screens).toEqual(['document', 'loading', 'error', 'loading', 'document']);
  });

  it('hides unexpected system messages from the view', async () => {
    const { controller } = setup();
    jest.spyOn(SaveGame, 'open').mockImplementationOnce(() => {
      throw new Error('Unexpected error with private system details');
    });
    await controller.open([save()], false);
    expect(controller.state).toEqual({ kind: 'error', code: 'read' });
  });

  it.each([
    ['opening a file', (c: OpenController, file: File) => c.open([file], false)],
    ['dropping a file', (c: OpenController, file: File) => c.drop(drop([], [file]))],
    ['starting the demo', (c: OpenController) => c.demo()],
    ['closing the editor', (c: OpenController) => c.cancel()],
  ] as const)('preserves pending edits when the user declines %s', async (_, replace) => {
    const { controller, screens, confirm } = setup();
    await controller.open([save()], false);
    const previous = opened(controller);
    previous.edit('boards', '4444');
    const file = save('S901');
    const read = jest.spyOn(file, 'arrayBuffer');
    await replace(controller, file);
    expect(opened(controller)).toBe(previous);
    expect(previous.session.text(0, 'boards')).toBe('4444');
    expect(screens).toEqual(['loading', 'document']);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(read).not.toHaveBeenCalled();
  });

  it('protects a dispatched copy on close and replacement until the user verifies receipt', async () => {
    const { controller, confirm } = setup();
    const send = captureDownloads();
    await controller.open([save('TRANS901(1).DAT')], false);
    const previous = opened(controller);
    previous.edit('logs', '103');
    previous.agreed = true;
    previous.prepareDownload();
    expect(send).toHaveBeenCalledTimes(1);
    controller.cancel();
    await controller.open([save()], false);
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(opened(controller)).toBe(previous);
    expect(previous.prepared).toBe(true);
    previous.confirmSaved();
    await controller.open([save()], false);
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(opened(controller).sourceName).toBe('TRANS900.DAT');
    expect(opened(controller).agreed).toBe(false);
  });

  it('asks only once when the user agrees to replace unsaved changes from a drop', async () => {
    const { controller, confirm } = setup();
    await controller.open([save()], false);
    opened(controller).edit('generals', '');
    confirm.mockReturnValue(true);
    await controller.drop(drop([], [save('S901')]));
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(opened(controller).exportName).toBe('TRANS901.DAT');
  });

  it('ignores a directory result that arrives after cancellation', async () => {
    const { controller, screens } = setup();
    const request = controller.drop(drop([folder([child('S903').entry])]));
    controller.cancel();
    await request;
    expect(screens).toEqual(['loading', 'idle']);
  });

  it.each([
    ['successful', false],
    ['failed', true],
  ] as const)('ignores a late %s read after a new document opens', async (_, fails) => {
    const { controller, screens } = setup();
    const pending = heldRead(fails);
    const request = controller.open([pending.file], false);
    await pending.started;
    const decode = jest.spyOn(SaveGame, 'open');
    await controller.open([save('S901')], false);
    pending.release();
    await request;
    expect(opened(controller).exportName).toBe('TRANS901.DAT');
    expect(decode).toHaveBeenCalledTimes(1);
    expect(screens).toEqual(['loading', 'loading', 'document']);
  });

  it('distinguishes overlapping reads while both have the same loading status', async () => {
    const { controller, screens } = setup();
    const first = heldRead(false);
    const second = heldRead(false);
    const earlier = controller.open([first.file], false);
    await first.started;
    const later = controller.open([second.file], false);
    await second.started;
    first.release();
    await earlier;
    expect(controller.state.kind).toBe('loading');
    controller.demo();
    second.release();
    await later;
    expect(opened(controller).isDemo).toBe(true);
    expect(screens).toEqual(['loading', 'loading', 'document']);
  });
});
