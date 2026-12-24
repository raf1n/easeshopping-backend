import { Transform } from 'class-transformer';

/** Forms send `""` when an optional reference is not chosen. Stores it as no value. */
export const BlankToNull = () => Transform(({ value }: { value: unknown }) => (value === '' ? null : value));
