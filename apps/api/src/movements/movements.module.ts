import { Module } from '@nestjs/common';

import { LotsModule } from '../lots/lots.module';

import { MovementsController } from './movements.controller';
import { MovementsService } from './movements.service';

@Module({
  imports: [LotsModule],
  controllers: [MovementsController],
  providers: [MovementsService]
})
export class MovementsModule {}
