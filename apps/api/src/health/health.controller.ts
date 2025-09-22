import { Body, Controller, Get, Param, Post } from '@nestjs/common';

import { CurrentUser } from '../common/decorators/current-user.decorator';

import { CreateHealthDto } from './dto/create-health.dto';
import { HealthService } from './health.service';

@Controller('lots/:lotId/health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  list(@CurrentUser() user: { id: string }, @Param('lotId') lotId: string) {
    return this.healthService.list(user.id, lotId);
  }

  @Post()
  create(
    @CurrentUser() user: { id: string },
    @Param('lotId') lotId: string,
    @Body() dto: CreateHealthDto
  ) {
    return this.healthService.create(user.id, lotId, dto);
  }
}
