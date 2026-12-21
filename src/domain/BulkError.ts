/**
 * A rejected batch. The view translates these codes without parsing exception text.
 * - amount: the operand is malformed or too large for at least one requested item.
 * - invalid: the selection is empty or addition needs a missing numeric value.
 * - overflow: addition would exceed a field's editing limit.
 */
export type BulkError = 'amount' | 'invalid' | 'overflow';
