import { Module } from '@nestjs/common';

import { LotsModule } from '../lots/lots.module';

import { HealthController } from './health.controller';
import { HealthService } from './health.service';

@Module({
  imports: [LotsModule],
  controllers: [HealthController],
  providers: [HealthService]
})
export class HealthModule {}
