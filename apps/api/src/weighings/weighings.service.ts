import { Injectable } from '@nestjs/common';

import { PrismaService } from '../common/prisma/prisma.service';
import { LotsService } from '../lots/lots.service';

import { CreateWeighingDto } from './dto/create-weighing.dto';

@Injectable()
export class WeighingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lotsService: LotsService
  ) {}

  async list(userId: string, lotId: string) {
    await this.lotsService.ensureLotAccess(userId, lotId);

    return this.prisma.weighingEvent.findMany({
      where: { lotId },
      orderBy: { date: 'desc' }
    });
  }

  async create(userId: string, lotId: string, dto: CreateWeighingDto) {
    await this.lotsService.ensureLotAccess(userId, lotId);

    const weighing = await this.prisma.weighingEvent.create({
      data: {
        lotId,
        date: new Date(dto.date),
        headcount: dto.headcount,
        avgWeightKg: dto.avgWeightKg,
        notes: dto.notes
      }
    });

    await this.prisma.lot.update({
      where: { id: lotId },
      data: {
        avgWeightKg: dto.avgWeightKg,
        headcount: dto.headcount
      }
    });

    return weighing;
  }
}
