/** For `@Check()`: the column only holds these values. */
export const oneOf = (column: string, values: readonly string[]): string =>
  `${column} IN (${values.map((value) => `'${value}'`).join(', ')})`;

/** For `@Check()`: none of these columns can be negative. */
export const notNegative = (...columns: string[]): string =>
  columns.map((column) => `${column} >= 0`).join(' AND ');
