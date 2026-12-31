/** @jest-environment jsdom */
import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/preact';
import { TransferError } from '../../../src/files/TransferError';
import { cs } from '../../../src/i18n/cs';
import { en } from '../../../src/i18n/en';
import { dictionaries, languages } from '../../../src/i18n/locale';
import { createSave, fixtureLayout } from '../../fixtures/createSave';
import { altered } from '../core/saveAssertions';
import { drop, folder, pickedFile } from '../files/browserFixtures';
import { choose, click, control, enter, mount, openFixture, pick, quantity } from './fixture';

describe('Opening a position', () => {
  it.each(languages)('opens and closes the translated help dialog in %s', (language) => {
    const catalog = dictionaries[language];
    mount();
    expect(document.documentElement.lang).toBe('en');
    choose('language', language);
    expect(document.documentElement.lang).toBe(language);
    expect(document.title).toBe(catalog.pageTitle);
    const dialog = screen.getByRole<HTMLDialogElement>('dialog', { hidden: true });
    // jsdom provides the element but does not implement native modal behavior.
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    fireEvent.click(screen.getByRole('button', { name: catalog.help }));
    expect(dialog.open).toBe(true);
    expect(within(dialog).getByText(catalog.helpOwner)).toBeDefined();
    expect(within(dialog).getByText(catalog.helpNoStorage)).toBeDefined();
    fireEvent.click(within(dialog).getByRole('button', { name: catalog.close }));
    expect(dialog.open).toBe(false);
    expect(control('demo').textContent).toContain(catalog.example);
  });

  it.each(['file', 'folder'] as const)('forwards the open button to the %s input', (kind) => {
    mount();
    const open = jest.spyOn(screen.getByTestId(kind), 'click').mockImplementation(() => undefined);
    fireEvent.click(screen.getByTestId('open-' + kind));
    expect(open).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['MAILS901.DAT', 'messages'],
    ['WORLD901.DAT', 'related'],
    ['SAVE.zip', 'zip'],
    ['TRANS900.DAT.exe', 'unknown'],
  ] as const)(
    'explains why %s cannot be edited without reading its contents',
    async (name, reason) => {
      const { read } = mount();
      pick('file', name);
      expect((await screen.findByTestId('error')).textContent).toContain(en.missing[reason]);
      for (const language of ['cs', 'ru', 'uk'] as const) {
        choose('language', language);
        expect(control('error').textContent).toContain(dictionaries[language].missing[reason]);
      }
      expect(read).not.toHaveBeenCalled();
      expect(screen.queryByTestId('editor')).toBeNull();
    },
  );

  it('clears stale inventory when the next file fails binary validation', async () => {
    const { read } = await openFixture();
    read.mockResolvedValueOnce(altered([0, 0]));
    pick('file', 'TRANS901.DAT');
    expect((await screen.findByTestId('error')).textContent).toContain(en.errors.format);
    expect(screen.queryByTestId('editor')).toBeNull();
    expect(screen.queryByTestId('save')).toBeNull();
    choose('language', 'cs');
    expect(control('error').textContent).toContain(cs.errors.format);
    pick('file', 'S902');
    expect((await screen.findByTestId('filename')).textContent).toBe('S902');
    expect(control('export-name').textContent).toContain('TRANS902.DAT');
    expect(screen.queryByTestId('error')).toBeNull();
  });

  it('shows a localized read failure without exposing private filesystem details', async () => {
    const { read } = mount();
    read.mockRejectedValueOnce(new TransferError('read', new Error('private-path')));
    pick('file', 'TRANS900.DAT');
    expect((await screen.findByTestId('error')).textContent).toContain(en.errors.read);
    expect(document.body.textContent).not.toContain('private-path');
  });

  it('reports an ambiguous building and keeps the remaining player accessible', async () => {
    const { read } = mount();
    read.mockResolvedValueOnce(altered([fixtureLayout.structures + 28 + 3, 0, 1]));
    pick('file', 'TRANS900.DAT');
    await screen.findByTestId('editor');
    expect(control('editor').textContent).toContain(en.skipped);
    expect(screen.queryByTestId('marker-1')).toBeNull();
    click('row-5');
    expect(control('player')).toMatchObject({ value: '1' });
    expect(quantity('generals').value).toBe('4');
  });

  it('keeps unsaved changes until the player accepts the translated discard warning', async () => {
    const { confirm, read } = await openFixture();
    enter('boards', 1234);
    choose('language', 'cs');
    pick('file', 'TRANS901.DAT');
    expect(confirm).toHaveBeenCalledWith(cs.discard);
    expect(read).toHaveBeenCalledTimes(1);
    expect(quantity('boards').value).toBe('1234');
    confirm.mockReturnValueOnce(true);
    pick('file', 'TRANS901.DAT');
    expect((await screen.findByTestId('filename')).textContent).toContain('TRANS901.DAT');
    expect(quantity('boards').value).toBe('22');
    expect(control('undo')).toMatchObject({ disabled: true });
  });

  it('keeps a closed file picker from discarding a pending edit', async () => {
    const { confirm, read } = await openFixture();
    enter('logs', 400);
    pick('file');
    expect(confirm).not.toHaveBeenCalled();
    expect(read).toHaveBeenCalledTimes(1);
    expect(quantity('logs').value).toBe('400');
  });

  it('ignores a previous read that completes after a later selection', async () => {
    const { read } = mount();
    let finish!: (data: Uint8Array) => void;
    read.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    pick('file', 'TRANS900.DAT');
    await waitFor(() => expect(read).toHaveBeenCalledTimes(1));
    expect(screen.getByText(en.loading)).toBeDefined();
    pick('file', 'TRANS901.DAT');
    await screen.findByTestId('editor');
    await act(async () => finish(createSave()));
    expect(control('filename').textContent).toContain('TRANS901.DAT');
    expect(screen.queryByTestId('error')).toBeNull();
  });

  it('isolates edits to the example from the first real save', async () => {
    const { read, confirm, download } = mount();
    click('demo');
    enter('logs', 2200);
    expect(control('save')).toMatchObject({ disabled: true });
    expect(read).not.toHaveBeenCalled();
    expect(download).not.toHaveBeenCalled();
    pick('file', 'TRANS900.DAT');
    await waitFor(() => expect(control('filename').textContent).toContain('TRANS900.DAT'));
    expect(confirm).not.toHaveBeenCalled();
    expect(quantity('logs').value).toBe('12');
    expect(control('undo')).toMatchObject({ disabled: true });
  });
});

describe('Choosing a save slot', () => {
  it('focuses the first available slot once for each new list', async () => {
    const { read } = mount();
    pick('file', 'TRANS901.DAT', 'TRANS900.DAT');
    const first = await screen.findByTestId('slot-TRANS900.DAT');
    expect(document.activeElement).toBe(first);
    const second = control('slot-TRANS901.DAT');
    second.focus();
    choose('language', 'cs');
    expect(document.activeElement).toBe(second);

    pick('file', 'TRANS903.DAT', 'TRANS902.DAT');
    const next = await screen.findByTestId('slot-TRANS902.DAT');
    expect(document.activeElement).toBe(next);
    expect(read).not.toHaveBeenCalled();
  });

  it.each(['lastModified', 'size'] as const)(
    'keeps ambiguous copies hidden until a fresh selection reports a different %s',
    async (property) => {
      const { read } = mount();
      const name = 'TRANS900.DAT';
      const first = new File(['A'], name, { lastModified: 1 });
      const second = new File(['B'], name, { lastModified: 999 });
      const files = [first, second, new File(['C'], 'TRANS901.DAT')];
      fireEvent.change(control('file'), { target: { files } });
      expect((await screen.findByRole('alert')).textContent).toContain(en.ambiguousFiles);

      // Simulate a later metadata read yielding a new value on the same handle.
      Object.defineProperty(second, property, { value: 2000 });
      choose('language', 'cs');
      expect(screen.getByRole('alert').textContent).toContain(cs.ambiguousFiles);
      expect(screen.queryByTestId('slot-' + name)).toBeNull();
      expect(screen.getAllByTestId(/^slot-/)).toHaveLength(1);

      fireEvent.change(control('file'), { target: { files } });
      expect(await screen.findAllByTestId('slot-' + name)).toHaveLength(2);
      expect(screen.queryByRole('alert')).toBeNull();
      expect(read).not.toHaveBeenCalled();
    },
  );

  it('requires a separate pick when the visible metadata cannot distinguish two files', async () => {
    const { read } = mount();
    const name = 'TRANS901.DAT';
    pick('file', name, name);
    const warning = await screen.findByRole('alert');
    expect(warning.textContent).toContain(en.ambiguousFiles);
    expect(warning.textContent).toContain(name);
    expect(screen.queryByTestId('slot-' + name)).toBeNull();
    expect(screen.queryByText(en.selectSlot)).toBeNull();
    expect(read).not.toHaveBeenCalled();
    choose('language', 'cs');
    expect(warning.textContent).toContain(cs.ambiguousFiles);
    pick('file', name);
    expect((await screen.findByTestId('filename')).textContent).toBe(name);
    expect(read).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps other choices available without automatically opening the last distinct slot', async () => {
    const { read } = mount();
    pick('file', 'S902', 'S902', 'S900', 'S901', 'S902', 'S900');
    const warning = await screen.findByRole('alert');
    expect(warning.textContent).toContain('S900, S902');
    expect(screen.queryAllByTestId(/^slot-/)).toHaveLength(1);
    expect(document.activeElement).toBe(control('slot-S901'));
    expect(read).not.toHaveBeenCalled();
    click('slot-S901');
    expect((await screen.findByTestId('filename')).textContent).toBe('S901');
    expect(read).toHaveBeenCalledTimes(1);
  });

  it.each([
    { difference: 'size', size: 2, time: 0 },
    { difference: 'visible time', size: 1, time: 1000 },
  ])(
    'keeps the file distinguished by $difference even under the same name',
    async ({ size, time }) => {
      const { read } = mount();
      const name = 'TRANS900.DAT';
      const distinct = new File([new Uint8Array(size)], name, { lastModified: time });
      // The first and last files have different bytes and millisecond values.
      // The local date shown by the picker still resolves to the same second.
      const files = [
        new File(['A'], name, { lastModified: 1 }),
        distinct,
        new File(['B'], name, { lastModified: 999 }),
      ];
      fireEvent.change(control('file'), { target: { files } });
      const candidate = await screen.findByTestId('slot-' + name);
      expect(screen.getByRole('alert').textContent).toContain(name);
      expect(candidate.textContent).toContain(size + ' B');
      expect(candidate.textContent).toContain(new Date(time).toLocaleString('en'));
      fireEvent.click(candidate);
      await screen.findByTestId('editor');
      expect(read).toHaveBeenCalledTimes(1);
      expect(read.mock.calls[0]?.[0]).toBe(distinct);
    },
  );

  it('waits for a specific choice before reading a folder with companion files and backups', async () => {
    const { read } = mount();
    pick(
      'folder',
      'SAVE/TRANS901.DAT',
      'SAVE/MAILS901.DAT',
      'SAVE/S900',
      'SAVE/backups/TRANS902.DAT',
    );
    await screen.findByTestId('slot-TRANS901.DAT');
    expect(read).not.toHaveBeenCalled();
    expect(screen.queryByTestId('slot-MAILS901.DAT')).toBeNull();
    expect(screen.queryByTestId('slot-TRANS902.DAT')).toBeNull();
    click('slot-TRANS901.DAT');
    await screen.findByTestId('editor');
    expect(read).toHaveBeenCalledTimes(1);
    expect(read).toHaveBeenCalledWith(expect.objectContaining({ name: 'TRANS901.DAT' }));
    expect(screen.queryByText(en.selectSlot)).toBeNull();
  });

  it('changes the file timestamp locale in the same render as the chooser heading', async () => {
    mount();
    pick('folder', 'SAVE/TRANS999.DAT');
    const candidate = await screen.findByTestId('slot-TRANS999.DAT');
    expect(candidate.textContent).toContain(new Date(1).toLocaleString('en'));
    choose('language', 'cs');
    expect(screen.getByText(cs.selectSlot)).toBeDefined();
    expect(candidate.textContent).toContain(new Date(1).toLocaleString('cs'));
    expect(candidate.textContent).not.toContain(cs.slot);
  });

  it('cancels the slot chooser without reading the first candidate', async () => {
    const { read } = mount();
    pick('folder', 'SAVE/TRANS900.DAT');
    fireEvent.click(await screen.findByRole('button', { name: en.cancel }));
    expect(screen.queryByTestId('slot-TRANS900.DAT')).toBeNull();
    expect(read).not.toHaveBeenCalled();
    expect(control('demo')).toBeDefined();
  });

  it('opens a file dropped on the document and removes the drag hint', async () => {
    mount();
    const dataTransfer = Object.assign(drop([], [pickedFile('S905')]), { types: ['Files'] });
    fireEvent.dragOver(document, { dataTransfer });
    expect(screen.getByText(en.dragActive)).toBeDefined();
    fireEvent(document, new MouseEvent('dragleave', { relatedTarget: control('demo') }));
    expect(screen.getByText(en.dragActive)).toBeDefined();
    fireEvent.dragLeave(document);
    expect(screen.queryByText(en.dragActive)).toBeNull();
    fireEvent.drop(document, { dataTransfer });
    expect((await screen.findByTestId('filename')).textContent).toBe('S905');
    expect(control('export-name').textContent).toContain('TRANS905.DAT');
    expect(screen.queryByText(en.dragActive)).toBeNull();
  });

  it.each([undefined, { types: ['text/plain'] }])(
    'leaves non-file drags alone for %j',
    (dataTransfer) => {
      const { read } = mount();
      expect(fireEvent.dragOver(document, { dataTransfer })).toBe(true);
      expect(screen.queryByText(en.dragActive)).toBeNull();
      expect(fireEvent.drop(document, { dataTransfer })).toBe(true);
      expect(read).not.toHaveBeenCalled();
    },
  );

  it('rejects simultaneous directory drops without reading either save', async () => {
    const { read } = mount();
    const dataTransfer = Object.assign(drop([folder(), folder()]), { types: ['Files'] });
    fireEvent.drop(document, { dataTransfer });
    expect((await screen.findByTestId('error')).textContent).toContain(en.errors.folders);
    expect(read).not.toHaveBeenCalled();
  });
});

it('closes a modified position only after the user confirms the loss of pending edits', async () => {
  const { confirm } = await openFixture();
  enter('logs', '800');
  fireEvent.click(screen.getByTestId('exit'));
  expect(quantity('logs').value).toBe('800');
  confirm.mockReturnValueOnce(true);
  fireEvent.click(screen.getByTestId('exit'));
  expect(screen.queryByTestId('editor')).toBeNull();
  expect(control('demo')).toBeDefined();
});
