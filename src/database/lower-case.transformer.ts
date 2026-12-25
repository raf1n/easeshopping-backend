import type { ValueTransformer } from 'typeorm';

/** Stores and looks up text in lower case, so emails match however they are typed. */
export const lowerCaseTransformer: ValueTransformer = {
  to: (value: unknown) => (typeof value === 'string' ? value.trim().toLowerCase() : value),
  from: (value: string | null) => value,
};
