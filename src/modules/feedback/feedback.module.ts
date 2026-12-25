import { Module } from '@nestjs/common';
import { ReportedItemsModule } from './reported-items/reported-items.module';
import { ReviewsModule } from './reviews/reviews.module';

@Module({
  imports: [ReviewsModule, ReportedItemsModule],
})
export class FeedbackModule {}
