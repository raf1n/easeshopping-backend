import type { ValueTransformer } from 'typeorm';

/** PostgreSQL returns `numeric` as text. The API returns it as a number. */
export const numericTransformer: ValueTransformer = {
  to: (value: number | null) => value,
  from: (value: string | null) => (value === null ? null : Number(value)),
};
