import { Module } from '@nestjs/common';

import { LotsModule } from '../lots/lots.module';

import { WeighingsController } from './weighings.controller';
import { WeighingsService } from './weighings.service';

@Module({
  imports: [LotsModule],
  controllers: [WeighingsController],
  providers: [WeighingsService]
})
export class WeighingsModule {}
