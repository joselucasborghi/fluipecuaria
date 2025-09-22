import { Injectable } from '@nestjs/common';

import { PrismaService } from '../common/prisma/prisma.service';
import { LotsService } from '../lots/lots.service';

import { CreateFeedDto } from './dto/create-feed.dto';

@Injectable()
export class FeedService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lotsService: LotsService
  ) {}

  async list(userId: string, lotId: string) {
    await this.lotsService.ensureLotAccess(userId, lotId);

    return this.prisma.feedEvent.findMany({
      where: { lotId },
      orderBy: { date: 'desc' }
    });
  }

  async create(userId: string, lotId: string, dto: CreateFeedDto) {
    const lot = await this.lotsService.ensureLotAccess(userId, lotId);

    const event = await this.prisma.feedEvent.create({
      data: {
        lotId,
        date: new Date(dto.date),
        description: dto.description,
        qtyPerHeadKg: dto.qtyPerHeadKg,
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
          category: 'alimentacao',
          description: dto.description,
          amount: dto.costTotal,
          notes: dto.notes
        }
      });
    }

    return event;
  }
}
