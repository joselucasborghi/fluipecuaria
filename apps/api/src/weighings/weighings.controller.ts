import { Body, Controller, Get, Param, Post } from '@nestjs/common';

import { CurrentUser } from '../common/decorators/current-user.decorator';

import { CreateWeighingDto } from './dto/create-weighing.dto';
import { WeighingsService } from './weighings.service';

@Controller('lots/:lotId/weighings')
export class WeighingsController {
  constructor(private readonly weighingsService: WeighingsService) {}

  @Get()
  list(@CurrentUser() user: { id: string }, @Param('lotId') lotId: string) {
    return this.weighingsService.list(user.id, lotId);
  }

  @Post()
  create(
    @CurrentUser() user: { id: string },
    @Param('lotId') lotId: string,
    @Body() dto: CreateWeighingDto
  ) {
    return this.weighingsService.create(user.id, lotId, dto);
  }
}
