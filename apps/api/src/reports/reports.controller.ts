import { Controller, Get, Query } from '@nestjs/common';

import { CurrentUser } from '../common/decorators/current-user.decorator';

import { ReportsService } from './reports.service';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('overview')
  overview(
    @CurrentUser() user: { id: string },
    @Query('propertyId') propertyId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string
  ) {
    return this.reportsService.overview(user.id, { propertyId, from, to });
  }
}
