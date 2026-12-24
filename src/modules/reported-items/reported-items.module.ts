import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductsModule } from '../products/products.module';
import { ReportedItem } from './entities/reported-item.entity';
import { ReportedItemsController } from './reported-items.controller';
import { ReportedItemsService } from './reported-items.service';

@Module({
  imports: [TypeOrmModule.forFeature([ReportedItem]), ProductsModule],
  controllers: [ReportedItemsController],
  providers: [ReportedItemsService],
})
export class ReportedItemsModule {}
