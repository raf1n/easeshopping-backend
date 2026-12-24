import { PageOf } from '../../../../common/dto/page.dto';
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

export class ProductStockReportPage extends PageOf(ProductStockReport) {}

export class ProductStockHistory extends Product {
  /** The latest 100 entries. */
  stockInData: Inventory[];
}
