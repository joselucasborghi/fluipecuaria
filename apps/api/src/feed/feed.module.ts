import { Module } from '@nestjs/common';

import { LotsModule } from '../lots/lots.module';

import { FeedController } from './feed.controller';
import { FeedService } from './feed.service';

@Module({
  imports: [LotsModule],
  controllers: [FeedController],
  providers: [FeedService]
})
export class FeedModule {}
