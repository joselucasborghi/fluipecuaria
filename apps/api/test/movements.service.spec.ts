import { BadRequestException } from '@nestjs/common';

import { MovementsService } from '../src/movements/movements.service';

const lotMock = {
  id: 'lot-id',
  propertyId: 'property-id',
  headcount: 10,
  avgWeightKg: 200
};

const createPrismaMock = () => {
  const tx = {
    lot: {
      update: jest.fn().mockResolvedValue(null)
    },
    movement: {
      create: jest.fn().mockResolvedValue({ id: 'movement-id' })
    },
    financeEntry: {
      create: jest.fn().mockResolvedValue(null)
    }
  };

  return {
    lot: {
      update: jest.fn()
    },
    movement: {
      findMany: jest.fn()
    },
    $transaction: jest.fn(async (callback: any) => callback(tx)),
    __tx: tx
  } as any;
};

describe('MovementsService', () => {
  let service: MovementsService;
  let prisma: ReturnType<typeof createPrismaMock>;
  let lotsService: { ensureLotAccess: jest.Mock };

  beforeEach(() => {
    prisma = createPrismaMock();
    lotsService = {
      ensureLotAccess: jest.fn().mockResolvedValue({ ...lotMock })
    };

    service = new MovementsService(prisma as any, lotsService as any);
  });

  it('should increase headcount on purchase', async () => {
    const dto = {
      propertyId: 'property-id',
      lotId: 'lot-id',
      date: '2024-02-01',
      headcount: 5,
      avgWeightKg: 180,
      totalPrice: 5000,
      counterparty: 'Ranch'
    };

    await service.purchase('user-id', dto as any);

    expect(lotsService.ensureLotAccess).toHaveBeenCalledWith('user-id', 'lot-id');
    expect(prisma.$transaction).toHaveBeenCalled();
    expect(prisma.__tx.lot.update).toHaveBeenCalledWith({
      where: { id: 'lot-id' },
      data: {
        headcount: 15,
        avgWeightKg: ((200 * 10) + 180 * 5) / 15
      }
    });
    expect(prisma.__tx.financeEntry.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          type: 'DESPESA',
          amount: 5000
        })
      })
    );
  });

  it('should throw when sale exceeds headcount', async () => {
    const dto = {
      propertyId: 'property-id',
      lotId: 'lot-id',
      date: '2024-02-01',
      headcount: 15,
      avgWeightKg: 200,
      totalPrice: 1000
    };

    await expect(service.sale('user-id', dto as any)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('should decrease origin and increase destination on transfer', async () => {
    const toLot = { ...lotMock, id: 'to-lot', headcount: 20, avgWeightKg: 250 };

    lotsService.ensureLotAccess
      .mockResolvedValueOnce({ ...lotMock })
      .mockResolvedValueOnce(toLot);

    const dto = {
      fromLotId: 'lot-id',
      toLotId: 'to-lot',
      date: '2024-02-01',
      headcount: 4,
      avgWeightKg: 220
    };

    await service.transfer('user-id', dto as any);

    expect(prisma.__tx.lot.update).toHaveBeenNthCalledWith(1, {
      where: { id: 'lot-id' },
      data: {
        headcount: 6
      }
    });
    expect(prisma.__tx.lot.update).toHaveBeenNthCalledWith(2, {
      where: { id: 'to-lot' },
      data: {
        headcount: 24,
        avgWeightKg: ((250 * 20) + 220 * 4) / 24
      }
    });
  });
});
