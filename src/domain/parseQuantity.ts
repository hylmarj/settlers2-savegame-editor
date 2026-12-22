/**
 * Parse a complete field, keeping partially typed text distinct from zero.
 *
 * Only one to five ASCII digits are accepted. Number conversion alone would
 * silently accept whitespace, hexadecimal input and exponential notation.
 * An existing save may exceed an editor ceiling. Its exact original count
 * remains valid so editing an unrelated field never forces a reduction.
 *
 * @param text - Untrimmed input supplied by the editor.
 * @param limit - Inclusive maximum permitted for a new value.
 * @param original - Loaded quantity, omitted when validating a bulk operand.
 * @returns The unsigned count, or null if the field needs attention.
 * @example
 * parseQuantity('00042', 9999); // 42
 * parseQuantity('1e3', 9999); // null
 * parseQuantity('40000', 30000, 40000); // 40000
 */
export function parseQuantity(text: string, limit: number, original?: number): number | null {
  if (!/^[0-9]{1,5}$/.test(text)) return null;
  const quantity = Number(text);
  return quantity <= limit || quantity === original ? quantity : null;
}
