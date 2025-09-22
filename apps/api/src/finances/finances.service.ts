import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../common/prisma/prisma.service';

import { CreateFinanceDto } from './dto/create-finance.dto';

@Injectable()
export class FinancesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, propertyId: string, from?: string, to?: string) {
    await this.ensurePropertyAccess(userId, propertyId);

    return this.prisma.financeEntry.findMany({
      where: {
        propertyId,
        date: {
          gte: from ? new Date(from) : undefined,
          lte: to ? new Date(to) : undefined
        }
      },
      orderBy: { date: 'desc' }
    });
  }

  async create(userId: string, propertyId: string, dto: CreateFinanceDto) {
    await this.ensurePropertyAccess(userId, propertyId);

    if (dto.lotId) {
      const lot = await this.prisma.lot.findUnique({ where: { id: dto.lotId } });
      if (!lot || lot.propertyId !== propertyId) {
        throw new ForbiddenException('Lot does not belong to property');
      }
    }

    return this.prisma.financeEntry.create({
      data: {
        propertyId,
        lotId: dto.lotId,
        date: new Date(dto.date),
        type: dto.type,
        category: dto.category,
        description: dto.description,
        amount: dto.amount,
        notes: dto.notes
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
}
