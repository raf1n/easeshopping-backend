import { InitialSchema1798136042085 } from './1798136042085-InitialSchema';
import { Accounts1798138966617 } from './1798138966617-Accounts';
import { BlockedSellers1798139338827 } from './1798139338827-BlockedSellers';
import { UnusedColumns1798139764857 } from './1798139764857-UnusedColumns';

/** Runs in this order. Add each new migration at the end. */
export const migrations = [
  InitialSchema1798136042085,
  Accounts1798138966617,
  BlockedSellers1798139338827,
  UnusedColumns1798139764857,
];
