import { Body, Controller, Get, Param, Post } from '@nestjs/common';

import { CurrentUser } from '../common/decorators/current-user.decorator';

import { DeathMovementDto } from './dto/death.dto';
import { PurchaseMovementDto } from './dto/purchase.dto';
import { SaleMovementDto } from './dto/sale.dto';
import { TransferMovementDto } from './dto/transfer.dto';
import { MovementsService } from './movements.service';

@Controller()
export class MovementsController {
  constructor(private readonly movementsService: MovementsService) {}

  @Get('lots/:lotId/movements')
  list(@CurrentUser() user: { id: string }, @Param('lotId') lotId: string) {
    return this.movementsService.list(user.id, lotId);
  }

  @Post('movements/transfer')
  transfer(@CurrentUser() user: { id: string }, @Body() dto: TransferMovementDto) {
    return this.movementsService.transfer(user.id, dto);
  }

  @Post('movements/purchase')
  purchase(@CurrentUser() user: { id: string }, @Body() dto: PurchaseMovementDto) {
    return this.movementsService.purchase(user.id, dto);
  }

  @Post('movements/sale')
  sale(@CurrentUser() user: { id: string }, @Body() dto: SaleMovementDto) {
    return this.movementsService.sale(user.id, dto);
  }

  @Post('movements/death')
  death(@CurrentUser() user: { id: string }, @Body() dto: DeathMovementDto) {
    return this.movementsService.death(user.id, dto);
  }
}
