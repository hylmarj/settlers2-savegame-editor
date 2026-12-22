/** @jest-environment node */
import { describe, expect, it } from '@jest/globals';
import { canonicalName, selectFiles, slotNumber } from '../../../src/files/selection';
import { pickedFile } from './browserFixtures';

describe('inventory filenames', () => {
  it.each([
    ['TRANS900.DAT', 'TRANS900.DAT', 1],
    ['trans901', 'TRANS901.DAT', 2],
    ['s902.dat', 'TRANS902.DAT', 3],
    ['S903', 'TRANS903.DAT', 4],
    ['TRANS904(1).dat', 'TRANS904.DAT', 5],
    ['s905 (12).DaT', 'TRANS905.DAT', 6],
    ['TRANS906-upraveno.DAT', 'TRANS906.DAT', 7],
    ['Trans907-upraveno (22).dat', 'TRANS907.DAT', 8],
    ['s908(10)', 'TRANS908.DAT', 9],
    ['TRANS909.DAT', 'TRANS909.DAT', 10],
    ['TRANS800.DAT', 'TRANS800.DAT', undefined],
    ['TRANS899.DAT', 'TRANS899.DAT', undefined],
    ['TRANS910.DAT', 'TRANS910.DAT', undefined],
    ['TRANS000.DAT', 'TRANS000.DAT', undefined],
    ['S999', 'TRANS999.DAT', undefined],
  ] as const)('maps %s to the correct name and manual slot', (input, name, slot) => {
    expect(canonicalName(input)).toBe(name);
    expect(slotNumber(input)).toBe(slot);
  });

  it.each([
    '',
    'TRANS90.DAT',
    'TRANS9000.DAT',
    'TRANS９００.DAT',
    'TRANS900.data',
    'S900.DAT.exe',
    'trans900.dat.zip',
    'TRANS900(0a).DAT',
    'S900  (12)',
    ' TRANS900.DAT',
    'TRANS900.DAT\n',
    'TRANS900\0.DAT',
    '../TRANS900.DAT',
    'SAVE\\TRANS900.DAT',
    'MAILS901.DAT',
    'zipTRANS900',
    'TRANS900Xdat',
  ])('rejects the malformed or unrelated name %j', (name) => {
    expect(canonicalName(name)).toBeUndefined();
    expect(slotNumber(name)).toBeUndefined();
  });
});

describe('slot selection', () => {
  it.each([
    ['MAILS900.DAT', 'messages'],
    ['mails900(2)', 'messages'],
    ['World900.Dat', 'related'],
    ['compy900 (2).dat', 'related'],
    ['CNTRL900.DAT', 'related'],
    ['CONTI900.DAT', 'related'],
    ['DESKT900.DAT', 'related'],
  ])('suggests the inventory matching %s', (name, reason) => {
    expect(selectFiles([pickedFile(name)])).toEqual({
      kind: 'missing',
      reason,
      expected: ['TRANS900.DAT'],
    });
  });

  it.each([
    { names: [], reason: 'unknown', expected: [] },
    { names: ['README.txt', 'mail900.dat'], reason: 'unknown', expected: [] },
    { names: ['archive.ZIP', 'unknown'], reason: 'zip', expected: [] },
    {
      names: ['MAILS901.DAT', 'MAILS900.DAT', 'MAILS901 (1).dat'],
      reason: 'messages',
      expected: ['TRANS900.DAT', 'TRANS901.DAT'],
    },
    {
      names: ['backup.zip', 'MAILS900.DAT', 'WORLD900.DAT'],
      reason: 'related',
      expected: ['TRANS900.DAT'],
    },
  ])('builds a deduplicated $reason hint for $names', ({ names, reason, expected }) => {
    expect(selectFiles(names.map(pickedFile))).toEqual({ kind: 'missing', reason, expected });
  });

  it.each([
    { companions: [] },
    { companions: ['MAILS900.DAT'] },
    { companions: ['DESKT900.DAT', 'notes.txt', 'WORLD900.DAT'] },
  ])('opens a single inventory with compatible companions $companions', ({ companions }) => {
    const file = pickedFile('TRANS900.DAT');
    const result = selectFiles([file, ...companions.map(pickedFile)]);
    expect(result.kind).toBe('single');
    if (result.kind === 'single') expect(result.file).toBe(file);
  });

  it.each([
    {
      path: 'SAVE/TRANS900.DAT',
      folder: true,
      extra: ['SAVE/backup/TRANS900.DAT', 'SAVE\\backup\\TRANS903.DAT'],
    },
    { path: 'SAVE/TRANS900.DAT', folder: true, extra: [] },
    { path: 'TRANS900.DAT', folder: true, extra: [] },
    { path: 'TRANS900.DAT', folder: false, extra: ['MAILS901.DAT', 'WORLD900.DAT'] },
  ])('asks before opening $path with extra files $extra', ({ path, folder, extra }) => {
    const file = pickedFile(path);
    const result = selectFiles([file, ...extra.map(pickedFile)], folder);
    expect(result.kind).toBe('choose');
    if (result.kind === 'choose') {
      expect(result.files).toHaveLength(1);
      expect(result.files[0]).toBe(file);
    }
  });

  it('groups aliases by slot and sorts download copies numerically without rewriting the original list', () => {
    const names = [
      'S901',
      'TRANS900(12).DAT',
      'trans900(2).dat',
      'TRANS900.DAT',
      'TRANS900.DAT',
      'DESKT902.DAT',
    ];
    const input = Object.freeze(names.map(pickedFile));
    const result = selectFiles(input);
    expect(result.kind).toBe('choose');
    if (result.kind === 'choose') {
      expect(result.files.map((file) => file.name)).toEqual([
        'TRANS900.DAT',
        'TRANS900.DAT',
        'trans900(2).dat',
        'TRANS900(12).DAT',
        'S901',
      ]);
      expect(result.files[0]).toBe(input[3]);
      expect(result.files[1]).toBe(input[4]);
    }
    expect(input.map((file) => file.name)).toEqual(names);
  });
});
