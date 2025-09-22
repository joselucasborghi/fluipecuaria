import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';

import { CurrentUser } from '../common/decorators/current-user.decorator';

import { CreateLotDto } from './dto/create-lot.dto';
import { UpdateLotDto } from './dto/update-lot.dto';
import { LotsService } from './lots.service';

@Controller()
export class LotsController {
  constructor(private readonly lotsService: LotsService) {}

  @Get('properties/:propertyId/lots')
  list(
    @CurrentUser() user: { id: string },
    @Param('propertyId') propertyId: string
  ) {
    return this.lotsService.list(user.id, propertyId);
  }

  @Post('properties/:propertyId/lots')
  create(
    @CurrentUser() user: { id: string },
    @Param('propertyId') propertyId: string,
    @Body() dto: CreateLotDto
  ) {
    return this.lotsService.create(user.id, propertyId, dto);
  }

  @Get('lots/:id')
  get(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.lotsService.getById(user.id, id);
  }

  @Put('lots/:id')
  update(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: UpdateLotDto
  ) {
    return this.lotsService.update(user.id, id, dto);
  }

  @Post('lots/:id/close')
  close(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.lotsService.close(user.id, id);
  }
}
