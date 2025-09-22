import { Injectable } from '@nestjs/common';
import { FinanceType, MovementType } from '@prisma/client';
import { differenceInDays } from 'date-fns';

import { PrismaService } from '../common/prisma/prisma.service';

interface OverviewFilters {
  propertyId?: string;
  from?: string;
  to?: string;
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(userId: string, filters: OverviewFilters) {
    const { propertyId, from, to } = filters;

    const dateFilter = {
      gte: from ? new Date(from) : undefined,
      lte: to ? new Date(to) : undefined
    };

    const properties = await this.prisma.property.findMany({
      where: {
        userId,
        ...(propertyId ? { id: propertyId } : {})
      },
      include: {
        lots: true
      }
    });

    const propertyIds = properties.map((property) => property.id);
    const lotIds = properties.flatMap((property) => property.lots.map((lot) => lot.id));

    if (propertyIds.length === 0) {
      return {
        headcountByProperty: [],
        totals: {
          totalHeadcount: 0,
          propertyCount: 0,
          mortalityRate: 0,
          totalExpense: 0,
          totalRevenue: 0
        },
        gmdByLot: [],
        costPerArroba: []
      };
    }

    const finances = await this.prisma.financeEntry.findMany({
      where: {
        propertyId: { in: propertyIds },
        date: dateFilter
      }
    });

    const movements = await this.prisma.movement.findMany({
      where: {
        propertyId: { in: propertyIds },
        date: dateFilter,
        type: { in: [MovementType.VENDA, MovementType.MORTE] }
      }
    });

    const weighings = await this.prisma.weighingEvent.findMany({
      where: {
        lotId: { in: lotIds },
        date: dateFilter
      },
      orderBy: { date: 'asc' }
    });

    const headcountByProperty = properties.map((property) => ({
      propertyId: property.id,
      name: property.name,
      headcount: property.lots.reduce((acc, lot) => acc + lot.headcount, 0)
    }));

    const totalHeadcount = headcountByProperty.reduce((acc, item) => acc + item.headcount, 0);
    const totalExpense = finances
      .filter((entry) => entry.type === FinanceType.DESPESA)
      .reduce((acc, entry) => acc + entry.amount, 0);
    const totalRevenue = finances
      .filter((entry) => entry.type === FinanceType.RECEITA)
      .reduce((acc, entry) => acc + entry.amount, 0);

    const totalDeaths = movements
      .filter((movement) => movement.type === MovementType.MORTE)
      .reduce((acc, movement) => acc + movement.headcount, 0);

    const mortalityRate = totalHeadcount + totalDeaths === 0 ? 0 : totalDeaths / (totalHeadcount + totalDeaths);

    const sales = movements.filter((movement) => movement.type === MovementType.VENDA);

    const arrobasVendidasByProperty = propertyIds.reduce<Record<string, number>>((acc, id) => {
      acc[id] = 0;
      return acc;
    }, {} as Record<string, number>);

    sales.forEach((sale) => {
      if (!sale.propertyId) {
        return;
      }
      const arrobas = (sale.headcount * sale.avgWeightKg) / 15;
      arrobasVendidasByProperty[sale.propertyId] =
        (arrobasVendidasByProperty[sale.propertyId] ?? 0) + arrobas;
    });

    const financesByProperty = propertyIds.reduce<Record<string, { expense: number; revenue: number }>>(
      (acc, id) => ({
        ...acc,
        [id]: { expense: 0, revenue: 0 }
      }),
      {}
    );

    finances.forEach((entry) => {
      if (entry.type === FinanceType.DESPESA) {
        financesByProperty[entry.propertyId].expense += entry.amount;
      } else {
        financesByProperty[entry.propertyId].revenue += entry.amount;
      }
    });

    const costPerArroba = properties.map((property) => {
      const arrobasVendidas = arrobasVendidasByProperty[property.id] ?? 0;
      const expenses = financesByProperty[property.id]?.expense ?? 0;
      const headcount = headcountByProperty.find((item) => item.propertyId === property.id)?.headcount ?? 0;

      const costPerArrobaValue = arrobasVendidas > 0 ? expenses / arrobasVendidas : null;
      const costPerHead = headcount > 0 ? expenses / headcount : null;

      return {
        propertyId: property.id,
        propertyName: property.name,
        costPerArroba: costPerArrobaValue,
        costPerHeadFallback: costPerArrobaValue ? null : costPerHead
      };
    });

    const gmdByLot = properties.flatMap((property) => {
      return property.lots.map((lot) => {
        const lotWeighings = weighings.filter((item) => item.lotId === lot.id);
        if (lotWeighings.length < 2) {
          return {
            lotId: lot.id,
            lotName: lot.name,
            propertyId: property.id,
            propertyName: property.name,
            gmd: null
          };
        }

        const first = lotWeighings[0];
        const last = lotWeighings[lotWeighings.length - 1];
        const days = differenceInDays(last.date, first.date) || 1;
        const gmd = (last.avgWeightKg - first.avgWeightKg) / days;

        return {
          lotId: lot.id,
          lotName: lot.name,
          propertyId: property.id,
          propertyName: property.name,
          gmd
        };
      });
    });

    return {
      headcountByProperty,
      totals: {
        totalHeadcount,
        propertyCount: properties.length,
        mortalityRate,
        totalExpense,
        totalRevenue
      },
      gmdByLot,
      costPerArroba
    };
  }
}
