import { BadRequestException, Injectable } from '@nestjs/common';
import { MovementType } from '@prisma/client';

import { PrismaService } from '../common/prisma/prisma.service';
import { LotsService } from '../lots/lots.service';

import { DeathMovementDto } from './dto/death.dto';
import { PurchaseMovementDto } from './dto/purchase.dto';
import { SaleMovementDto } from './dto/sale.dto';
import { TransferMovementDto } from './dto/transfer.dto';

@Injectable()
export class MovementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lotsService: LotsService
  ) {}

  async list(userId: string, lotId: string) {
    await this.lotsService.ensureLotAccess(userId, lotId);

    return this.prisma.movement.findMany({
      where: {
        OR: [{ fromLotId: lotId }, { toLotId: lotId }]
      },
      orderBy: { date: 'desc' },
      include: {
        fromLot: true,
        toLot: true
      }
    });
  }

  async transfer(userId: string, dto: TransferMovementDto) {
    if (dto.fromLotId === dto.toLotId) {
      throw new BadRequestException('Cannot transfer within the same lot');
    }

    const [fromLot, toLot] = await Promise.all([
      this.lotsService.ensureLotAccess(userId, dto.fromLotId),
      this.lotsService.ensureLotAccess(userId, dto.toLotId)
    ]);

    if (dto.headcount > fromLot.headcount) {
      throw new BadRequestException('Not enough animals in origin lot');
    }

    const toHeadcount = toLot.headcount + dto.headcount;
    const toAvgWeight =
      toHeadcount === 0
        ? toLot.avgWeightKg
        : ((toLot.avgWeightKg * toLot.headcount) + dto.avgWeightKg * dto.headcount) / toHeadcount;

    const fromHeadcount = fromLot.headcount - dto.headcount;

    return this.prisma.$transaction(async (tx) => {
      await tx.lot.update({
        where: { id: fromLot.id },
        data: {
          headcount: fromHeadcount
        }
      });

      await tx.lot.update({
        where: { id: toLot.id },
        data: {
          headcount: toHeadcount,
          avgWeightKg: toAvgWeight
        }
      });

      return tx.movement.create({
        data: {
          type: MovementType.TRANSFERENCIA,
          date: new Date(dto.date),
          headcount: dto.headcount,
          avgWeightKg: dto.avgWeightKg,
          fromLotId: fromLot.id,
          toLotId: toLot.id,
          propertyId: toLot.propertyId,
          notes: dto.notes
        }
      });
    });
  }

  async purchase(userId: string, dto: PurchaseMovementDto) {
    const lot = await this.lotsService.ensureLotAccess(userId, dto.lotId);

    if (lot.propertyId !== dto.propertyId) {
      throw new BadRequestException('Lot does not belong to property');
    }

    const newHeadcount = lot.headcount + dto.headcount;
    const newAvgWeight =
      newHeadcount === 0
        ? lot.avgWeightKg
        : ((lot.avgWeightKg * lot.headcount) + dto.avgWeightKg * dto.headcount) / newHeadcount;

    return this.prisma.$transaction(async (tx) => {
      await tx.lot.update({
        where: { id: lot.id },
        data: {
          headcount: newHeadcount,
          avgWeightKg: newAvgWeight
        }
      });

      const movement = await tx.movement.create({
        data: {
          type: MovementType.COMPRA,
          date: new Date(dto.date),
          headcount: dto.headcount,
          avgWeightKg: dto.avgWeightKg,
          toLotId: lot.id,
          propertyId: lot.propertyId,
          totalPrice: dto.totalPrice,
          counterparty: dto.counterparty,
          notes: dto.notes
        }
      });

      if (dto.totalPrice && dto.totalPrice > 0) {
        await tx.financeEntry.create({
          data: {
            propertyId: lot.propertyId,
            lotId: lot.id,
            date: new Date(dto.date),
            type: 'DESPESA',
            category: 'compra_animais',
            description: dto.counterparty,
            amount: dto.totalPrice,
            notes: dto.notes
          }
        });
      }

      return movement;
    });
  }

  async sale(userId: string, dto: SaleMovementDto) {
    const lot = await this.lotsService.ensureLotAccess(userId, dto.lotId);

    if (lot.propertyId !== dto.propertyId) {
      throw new BadRequestException('Lot does not belong to property');
    }

    if (dto.headcount > lot.headcount) {
      throw new BadRequestException('Not enough animals in lot');
    }

    const newHeadcount = lot.headcount - dto.headcount;

    return this.prisma.$transaction(async (tx) => {
      await tx.lot.update({
        where: { id: lot.id },
        data: {
          headcount: newHeadcount
        }
      });

      const movement = await tx.movement.create({
        data: {
          type: MovementType.VENDA,
          date: new Date(dto.date),
          headcount: dto.headcount,
          avgWeightKg: dto.avgWeightKg,
          fromLotId: lot.id,
          propertyId: lot.propertyId,
          totalPrice: dto.totalPrice,
          counterparty: dto.counterparty,
          notes: dto.notes
        }
      });

      if (dto.totalPrice && dto.totalPrice > 0) {
        await tx.financeEntry.create({
          data: {
            propertyId: lot.propertyId,
            lotId: lot.id,
            date: new Date(dto.date),
            type: 'RECEITA',
            category: 'venda_animais',
            description: dto.counterparty,
            amount: dto.totalPrice,
            notes: dto.notes
          }
        });
      }

      return movement;
    });
  }

  async death(userId: string, dto: DeathMovementDto) {
    const lot = await this.lotsService.ensureLotAccess(userId, dto.lotId);

    if (dto.headcount > lot.headcount) {
      throw new BadRequestException('Not enough animals in lot');
    }

    const newHeadcount = lot.headcount - dto.headcount;

    return this.prisma.$transaction(async (tx) => {
      await tx.lot.update({
        where: { id: lot.id },
        data: {
          headcount: newHeadcount
        }
      });

      return tx.movement.create({
        data: {
          type: MovementType.MORTE,
          date: new Date(dto.date),
          headcount: dto.headcount,
          avgWeightKg: dto.avgWeightKg,
          fromLotId: lot.id,
          propertyId: lot.propertyId,
          notes: dto.notes
        }
      });
    });
  }
}
