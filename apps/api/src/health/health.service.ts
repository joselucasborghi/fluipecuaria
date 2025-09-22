import { Injectable } from '@nestjs/common';

import { PrismaService } from '../common/prisma/prisma.service';
import { LotsService } from '../lots/lots.service';

import { CreateHealthDto } from './dto/create-health.dto';

@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lotsService: LotsService
  ) {}

  async list(userId: string, lotId: string) {
    await this.lotsService.ensureLotAccess(userId, lotId);

    return this.prisma.healthEvent.findMany({
      where: { lotId },
      orderBy: { date: 'desc' }
    });
  }

  async create(userId: string, lotId: string, dto: CreateHealthDto) {
    const lot = await this.lotsService.ensureLotAccess(userId, lotId);

    const event = await this.prisma.healthEvent.create({
      data: {
        lotId,
        date: new Date(dto.date),
        type: dto.type,
        product: dto.product,
        dose: dto.dose,
        costTotal: dto.costTotal,
        notes: dto.notes
      }
    });

    if (dto.costTotal && dto.costTotal > 0) {
      await this.prisma.financeEntry.create({
        data: {
          propertyId: lot.propertyId,
          lotId,
          date: new Date(dto.date),
          type: 'DESPESA',
          category: 'sanidade',
          description: dto.product,
          amount: dto.costTotal,
          notes: dto.notes
        }
      });
    }

    return event;
  }
}
