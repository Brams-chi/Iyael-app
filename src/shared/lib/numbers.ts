/** Número → texto para un TextInput, con coma decimal; `null` → vacío. */
export const toInputText = (value: number | null | undefined) => (value == null ? '' : String(value).replace('.', ','));

/** Número con coma decimal para mostrar. */
export const formatDecimal = (value: number) => String(Math.round(value * 10) / 10).replace('.', ',');
