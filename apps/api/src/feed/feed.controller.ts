import { Body, Controller, Get, Param, Post } from '@nestjs/common';

import { CurrentUser } from '../common/decorators/current-user.decorator';

import { CreateFeedDto } from './dto/create-feed.dto';
import { FeedService } from './feed.service';

@Controller('lots/:lotId/feed')
export class FeedController {
  constructor(private readonly feedService: FeedService) {}

  @Get()
  list(@CurrentUser() user: { id: string }, @Param('lotId') lotId: string) {
    return this.feedService.list(user.id, lotId);
  }

  @Post()
  create(
    @CurrentUser() user: { id: string },
    @Param('lotId') lotId: string,
    @Body() dto: CreateFeedDto
  ) {
    return this.feedService.create(user.id, lotId, dto);
  }
}
