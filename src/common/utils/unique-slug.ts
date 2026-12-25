import { nanoid } from 'nanoid';

/** Builds a readable identifier, such as `blue_shirt_V1StGXR8_Z5jdHi6B-myT`. */
export function uniqueSlug(name = ''): string {
  const readable = name
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .trim()
    .toLowerCase()
    .replace(/ +/g, '_')
    .slice(0, 80);
  return `${readable}_${nanoid()}`;
}
