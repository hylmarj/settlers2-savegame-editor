import type { Selection } from './FileSelection';

export type { Selection } from './FileSelection';

// Accept the aliases supported by the original Czech editor. Never accept extra extensions.
const inventory = /^(?:TRANS|S)(\d{3})(?:-upraveno)?(?: ?\(\d+\))?(?:\.dat)?$/i;
const companion = /^(MAILS|WORLD|COMPY|CNTRL|CONTI|DESKT)(\d{3})(?: ?\(\d+\))?(?:\.dat)?$/i;
const sav = /^[^\\/]+\.sav$/i;
const archive = /\.zip$/i;
const nameOrder = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

/**
 * Resolve a supported basename to the inventory filename expected by DOS.
 * This only classifies the name. The binary parser still checks the content.
 * @param name - Basename of an input file, without any directory.
 * @returns Canonical TRANS filename, or undefined for another kind of file.
 * @example canonicalName('s900 (2).dat') // 'TRANS900.DAT'
 */
export function canonicalName(name: string): string | undefined {
  const digits = inventory.exec(name)?.[1];
  return digits === undefined ? undefined : 'TRANS' + digits + '.DAT';
}

/**
 * Keep a safe SAV basename. An inventory identified by magic under a DOS alias
 * receives the correct extension instead of overwriting a TRANS companion.
 * @param name - Browser-supplied basename.
 * @returns A local download name, or undefined for paths and unrelated files.
 */
export function savName(name: string): string | undefined {
  if (sav.test(name) && !Array.from(name).some((c) => c.charCodeAt(0) < 32)) return name;
  if (canonicalName(name)) return name.replace(/\.dat$/i, '') + '.sav';
  return undefined;
}

/**
 * Give each downloaded RttR copy a different basename from its input.
 * Keep the original label intact, including accents and earlier edit suffixes.
 * A second edit of the downloaded copy must also leave its source untouched.
 * @param name - Browser basename accepted by the shared file picker.
 * @returns Suggested copy name, or undefined if the name is unsafe or unsupported.
 * @example editedSavName('Îles.SAV') // 'Îles-edited.sav'
 */
export function editedSavName(name: string): string | undefined {
  return savName(name)?.replace(/\.sav$/i, '-edited.sav');
}

/**
 * Convert a manual save suffix to its one-based position in the load dialog.
 * @param name - Supported inventory name or alias.
 * @returns Slot 1 through 10, or undefined for other names including autosaves.
 * @example slotNumber('TRANS901.DAT') // 2
 */
export function slotNumber(name: string): number | undefined {
  const suffix = Number(inventory.exec(name)?.[1]);
  return suffix >= 900 && suffix <= 909 ? suffix - 899 : undefined;
}

/**
 * Limit directory entry resolution to files that can affect the picker or its hints.
 * @param name - Direct child name reported by a dropped directory.
 * @returns True for inventory, companion and archive candidates.
 */
export function relevantName(name: string): boolean {
  return inventory.test(name) || sav.test(name) || companion.test(name) || archive.test(name);
}

/**
 * Keep nested backup folders separate from the selected SAVE folder.
 * Ordinary file picks and direct drops may have no relative path at all.
 * @param file - A file provided by the browser.
 * @returns True if the path has at most one directory component.
 */
function directChild(file: File): boolean {
  return (file.webkitRelativePath || '').split(/[\\/]/).length <= 2;
}

/**
 * Group candidates by slot, then prefer the original filename over renamed copies.
 * Retain duplicate entries so the player can compare their sizes and dates.
 * @param files - Files at one directory level.
 * @returns New array of inventory files, stably sorted within equivalent names.
 */
function candidates(files: readonly File[]): File[] {
  return files
    .flatMap((file) => {
      const name = canonicalName(file.name) ?? savName(file.name);
      return name === undefined
        ? []
        : [{ file, name, alias: Number(name !== file.name.toUpperCase()) }];
    })
    .sort(
      (a, b) =>
        nameOrder.compare(a.name, b.name) ||
        a.alias - b.alias ||
        nameOrder.compare(a.file.name, b.file.name),
    )
    .map((candidate) => candidate.file);
}

/**
 * Build a recovery hint without loading companion files or guessing their contents.
 * @param files - Directly selected files with no usable inventory candidate.
 * @param expected - Canonical inventory names inferred from companion suffixes.
 * @returns A missing selection with a reason the view can translate.
 */
function missing(files: readonly File[], expected: Set<string>): Selection {
  if (expected.size) {
    const messagesOnly = files.every(
      (file) => !companion.test(file.name) || /^MAILS/i.test(file.name),
    );
    return {
      kind: 'missing',
      reason: messagesOnly ? 'messages' : 'related',
      expected: [...expected].sort(),
    };
  }
  return {
    kind: 'missing',
    reason: files.some((file) => archive.test(file.name)) ? 'zip' : 'unknown',
    expected: [],
  };
}

/**
 * Resolve a picker or drop selection using only metadata. A folder always opens
 * the chooser, even if it has one candidate. A mixed-slot selection also needs
 * confirmation to prevent editing the wrong slot by accident.
 * @param files - Browser file handles in arbitrary order.
 * @param folder - True for directory selection or directory drop.
 * @returns One file, a choice of files or a structured recovery hint.
 * @example selectFiles([new File([], 'MAILS900.DAT')], false)
 */
export function selectFiles(files: readonly File[], folder = false): Selection {
  const visible = folder ? files.filter(directChild) : files;
  const stocks = candidates(visible);
  const expected = new Set<string>();
  for (const file of visible) {
    const digits = companion.exec(file.name)?.[2];
    if (digits !== undefined) expected.add('TRANS' + digits + '.DAT');
  }
  const first = stocks[0];
  if (!first) return missing(visible, expected);
  const firstName = canonicalName(first.name);
  const mixed = [...expected].some((name) => name !== firstName);
  if (folder || stocks.length > 1 || mixed) return { kind: 'choose', files: stocks };
  return { kind: 'single', file: first };
}
