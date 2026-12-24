import { Module } from '@nestjs/common';
import { BrandsModule } from './brands/brands.module';
import { CategoriesModule } from './categories/categories.module';
import { InventoriesModule } from './inventories/inventories.module';
import { ProductImportModule } from './product-import/product-import.module';
import { ProductsModule } from './products/products.module';
import { SubCategoriesModule } from './sub-categories/sub-categories.module';

@Module({
  imports: [
    ProductsModule,
    ProductImportModule,
    CategoriesModule,
    SubCategoriesModule,
    BrandsModule,
    InventoriesModule,
  ],
})
export class CatalogModule {}
