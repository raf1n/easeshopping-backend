import { Product } from '../../products/entities/product.entity';
import { Inventory, type StockMovement } from '../entities/inventory.entity';

export class StockTotal {
  /** The kind of movement. The admin panel reads it under this name. */
  _id: StockMovement;
  totalCount: number;
  all_data: Inventory[];
}

export class ProductStockReport extends Product {
  stockData: StockTotal[];
}

export class ProductStockHistory extends Product {
  stockInData: Inventory[];
}
