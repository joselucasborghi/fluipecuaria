import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { LotStatus } from '@prisma/client';

import { PrismaService } from '../common/prisma/prisma.service';

import { CreateLotDto } from './dto/create-lot.dto';
import { UpdateLotDto } from './dto/update-lot.dto';

@Injectable()
export class LotsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, propertyId: string) {
    await this.ensurePropertyAccess(userId, propertyId);

    return this.prisma.lot.findMany({
      where: { propertyId },
      orderBy: { createdAt: 'desc' }
    });
  }

  async create(userId: string, propertyId: string, dto: CreateLotDto) {
    await this.ensurePropertyAccess(userId, propertyId);

    return this.prisma.lot.create({
      data: {
        propertyId,
        name: dto.name,
        category: dto.category,
        headcount: dto.headcount,
        avgWeightKg: dto.avgWeightKg,
        startDate: new Date(dto.startDate),
        notes: dto.notes
      }
    });
  }

  async getById(userId: string, id: string) {
    const lot = await this.prisma.lot.findUnique({
      where: { id },
      include: {
        property: true,
        weighings: { orderBy: { date: 'desc' } },
        healthEvents: { orderBy: { date: 'desc' } },
        feedEvents: { orderBy: { date: 'desc' } },
        movementsIn: { orderBy: { date: 'desc' } },
        movementsOut: { orderBy: { date: 'desc' } },
        finances: { orderBy: { date: 'desc' } }
      }
    });

    if (!lot) {
      throw new NotFoundException('Lot not found');
    }

    if (lot.property.userId !== userId) {
      throw new ForbiddenException();
    }

    return lot;
  }

  async update(userId: string, id: string, dto: UpdateLotDto) {
    await this.ensureLotAccess(userId, id);

    return this.prisma.lot.update({
      where: { id },
      data: {
        name: dto.name,
        category: dto.category,
        headcount: dto.headcount,
        avgWeightKg: dto.avgWeightKg,
        status: dto.status,
        notes: dto.notes
      }
    });
  }

  async close(userId: string, id: string) {
    await this.ensureLotAccess(userId, id);

    return this.prisma.lot.update({
      where: { id },
      data: {
        status: LotStatus.ENCERRADO
      }
    });
  }

  async adjustHeadcount(lotId: string, deltaHeadcount: number, newAverageWeight?: number) {
    const lot = await this.prisma.lot.findUnique({ where: { id: lotId } });
    if (!lot) {
      throw new NotFoundException('Lot not found');
    }

    const updatedHeadcount = lot.headcount + deltaHeadcount;
    if (updatedHeadcount < 0) {
      throw new BadRequestException('Lot headcount cannot be negative');
    }

    return this.prisma.lot.update({
      where: { id: lotId },
      data: {
        headcount: updatedHeadcount,
        avgWeightKg: newAverageWeight ?? lot.avgWeightKg
      }
    });
  }

  private async ensurePropertyAccess(userId: string, propertyId: string) {
    const property = await this.prisma.property.findUnique({ where: { id: propertyId } });
    if (!property) {
      throw new NotFoundException('Property not found');
    }
    if (property.userId !== userId) {
      throw new ForbiddenException();
    }
  }

  async ensureLotAccess(userId: string, lotId: string) {
    const lot = await this.prisma.lot.findUnique({
      where: { id: lotId },
      include: { property: true }
    });

    if (!lot) {
      throw new NotFoundException('Lot not found');
    }

    if (lot.property.userId !== userId) {
      throw new ForbiddenException();
    }

    return lot;
  }
}
