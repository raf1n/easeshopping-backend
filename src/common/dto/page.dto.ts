import type { Type } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

export interface Page<T> {
  items: T[];

  /** How many records there are on all pages together. */
  total: number;
}

/** Describes one page of `Item` in the API document: `class UserPage extends PageOf(User) {}`. */
export function PageOf<T>(Item: Type<T>) {
  abstract class ItemPage implements Page<T> {
    @ApiProperty({ type: [Item] })
    items: T[];

    @ApiProperty({ description: 'How many records there are on all pages together.' })
    total: number;
  }
  return ItemPage;
}
