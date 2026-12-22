/**
 * Capture the metadata shown for this selection. A subsequent render may
 * translate the date, but must not ask a disk-backed handle for a new value.
 * The handle itself is retained for reading only after the user picks a row.
 * @param files - Inventory candidates already sorted by the import coordinator.
 * @returns One size and timestamp per candidate in the original order.
 */
export function snapshotFiles(files: readonly File[]) {
  return files.map((file) => ({ file, size: file.size, lastModified: file.lastModified }));
}

/**
 * Offer only files a player can distinguish by the metadata shown in the picker.
 * Compare the displayed time because different timestamps within one second
 * can produce identical labels. File order and the actual handles are preserved.
 * @param files - Metadata captured when the current selection was received.
 * @param locale - Language used for the modification time in each row.
 * @returns Unique rows and the names of all groups that require a separate pick.
 */
export function fileChoices(files: ReturnType<typeof snapshotFiles>, locale: string) {
  const rows = new Map<string, { file: File; size: number; modified: string } | null>();
  const ambiguous = new Set<string>();
  for (const { file, size, lastModified } of files) {
    const modified = new Date(lastModified).toLocaleString(locale);
    const key = JSON.stringify([file.name, size, modified]);
    if (rows.has(key)) {
      // Keep the key occupied so a third copy cannot become selectable.
      rows.set(key, null);
      ambiguous.add(file.name);
    } else {
      rows.set(key, { file, size, modified });
    }
  }
  return {
    choices: [...rows.values()].filter((row) => row !== null),
    ambiguous: [...ambiguous],
  };
}
