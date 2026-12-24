import { Product } from '../../products/entities/product.entity';
import { Inventory, type StockMovement } from '../entities/inventory.entity';

export class StockTotal {
  type: StockMovement;
  totalCount: number;
  allData: Inventory[];
}

export class ProductStockReport extends Product {
  stockData: StockTotal[];
}

export class ProductStockHistory extends Product {
  stockInData: Inventory[];
}
