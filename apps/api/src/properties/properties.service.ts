import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Property } from '@prisma/client';

import { PrismaService } from '../common/prisma/prisma.service';

import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';

@Injectable()
export class PropertiesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string) {
    const properties = await this.prisma.property.findMany({
      where: { userId },
      include: {
        lots: true,
        finances: {
          select: { amount: true, type: true }
        }
      }
    });

    return properties.map((property) => {
      const headcount = property.lots.reduce((acc, lot) => acc + lot.headcount, 0);
      const totalLots = property.lots.length;
      const totalDespesa = property.finances
        .filter((entry) => entry.type === 'DESPESA')
        .reduce((acc, entry) => acc + entry.amount, 0);
      const totalReceita = property.finances
        .filter((entry) => entry.type === 'RECEITA')
        .reduce((acc, entry) => acc + entry.amount, 0);

      const { finances, ...rest } = property;
      return {
        ...rest,
        headcount,
        totalLots,
        totalDespesa,
        totalReceita
      };
    });
  }

  async create(userId: string, dto: CreatePropertyDto): Promise<Property> {
    return this.prisma.property.create({
      data: {
        userId,
        name: dto.name,
        city: dto.city,
        state: dto.state,
        areaHa: dto.areaHa
      }
    });
  }

  async getById(userId: string, id: string) {
    const property = await this.prisma.property.findUnique({
      where: { id },
      include: {
        lots: true,
        finances: true
      }
    });

    if (!property) {
      throw new NotFoundException('Property not found');
    }

    if (property.userId !== userId) {
      throw new ForbiddenException();
    }

    return property;
  }

  async update(userId: string, id: string, dto: UpdatePropertyDto) {
    await this.ensureOwnership(userId, id);

    return this.prisma.property.update({
      where: { id },
      data: dto
    });
  }

  async remove(userId: string, id: string) {
    const property = await this.prisma.property.findUnique({
      where: { id },
      include: {
        lots: true,
        finances: true
      }
    });

    if (!property) {
      throw new NotFoundException('Property not found');
    }

    if (property.userId !== userId) {
      throw new ForbiddenException();
    }

    if (property.lots.length > 0 || property.finances.length > 0) {
      throw new BadRequestException('Cannot delete property with related data');
    }

    await this.prisma.property.delete({ where: { id } });
    return { success: true };
  }

  private async ensureOwnership(userId: string, propertyId: string) {
    const property = await this.prisma.property.findUnique({ where: { id: propertyId } });
    if (!property) {
      throw new NotFoundException('Property not found');
    }
    if (property.userId !== userId) {
      throw new ForbiddenException();
    }
  }
}
