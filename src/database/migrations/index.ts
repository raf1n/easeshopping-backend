import { InitialSchema1798136042085 } from './1798136042085-InitialSchema';
import { Accounts1798138966617 } from './1798138966617-Accounts';
import { BlockedSellers1798139338827 } from './1798139338827-BlockedSellers';
import { UnusedColumns1798139764857 } from './1798139764857-UnusedColumns';
import { SellerApplications1798140427147 } from './1798140427147-SellerApplications';
import { StricterRules1798140788646 } from './1798140788646-StricterRules';
import { ShopRules1798141160466 } from './1798141160466-ShopRules';

/** Runs in this order. Add each new migration at the end. */
export const migrations = [
  InitialSchema1798136042085,
  Accounts1798138966617,
  BlockedSellers1798139338827,
  UnusedColumns1798139764857,
  SellerApplications1798140427147,
  StricterRules1798140788646,
  ShopRules1798141160466,
];
