import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';

import { CurrentUser } from '../common/decorators/current-user.decorator';

import { CreateFinanceDto } from './dto/create-finance.dto';
import { FinancesService } from './finances.service';

@Controller('properties/:propertyId/finances')
export class FinancesController {
  constructor(private readonly financesService: FinancesService) {}

  @Get()
  list(
    @CurrentUser() user: { id: string },
    @Param('propertyId') propertyId: string,
    @Query('from') from?: string,
    @Query('to') to?: string
  ) {
    return this.financesService.list(user.id, propertyId, from, to);
  }

  @Post()
  create(
    @CurrentUser() user: { id: string },
    @Param('propertyId') propertyId: string,
    @Body() dto: CreateFinanceDto
  ) {
    return this.financesService.create(user.id, propertyId, dto);
  }
}
