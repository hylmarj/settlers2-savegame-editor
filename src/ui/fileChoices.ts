/**
 * Offer only files a player can distinguish by the metadata shown in the picker.
 * Compare the displayed time because different timestamps within one second
 * can produce identical labels. File order and the actual handles are preserved.
 * @param files - Inventory candidates already sorted by the import coordinator.
 * @param locale - Language used for the modification time in each row.
 * @returns Unique rows and the names of all groups that require a separate pick.
 */
export function fileChoices(files: readonly File[], locale: string) {
  const rows = new Map<string, { file: File; modified: string } | null>();
  const ambiguous = new Set<string>();
  for (const file of files) {
    const modified = new Date(file.lastModified).toLocaleString(locale);
    const key = JSON.stringify([file.name, file.size, modified]);
    if (rows.has(key)) {
      // Keep the key occupied so a third copy cannot become selectable.
      rows.set(key, null);
      ambiguous.add(file.name);
    } else {
      rows.set(key, { file, modified });
    }
  }
  return {
    choices: [...rows.values()].filter((row) => row !== null),
    ambiguous: [...ambiguous],
  };
}
