import { Module } from '@nestjs/common';
import { SslCommerzGateway } from './sslcommerz.gateway';

@Module({
  providers: [SslCommerzGateway],
  exports: [SslCommerzGateway],
})
export class PaymentsModule {}
