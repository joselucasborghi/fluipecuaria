import { PrismaClient, LotCategory, LotStatus, MovementType, HealthType, FinanceType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // limpa base
  await prisma.movement.deleteMany();
  await prisma.feedEvent.deleteMany();
  await prisma.healthEvent.deleteMany();
  await prisma.weighingEvent.deleteMany();
  await prisma.financeEntry.deleteMany();
  await prisma.lot.deleteMany();
  await prisma.property.deleteMany();
  await prisma.user.deleteMany();

  // usuário demo
  const user = await prisma.user.create({
    data: {
      name: 'Demo',
      email: 'demo@fluipecuaria.app',
      passwordHash: await bcrypt.hash('admin123', 10)
    }
  });

  // propriedades
  const prop1 = await prisma.property.create({
    data: { userId: user.id, name: 'Sítio São José', city: 'Cacoal', state: 'RO', areaHa: 12 }
  });
  const prop2 = await prisma.property.create({
    data: { userId: user.id, name: 'Chácara Boa Vista', city: 'Cacoal', state: 'RO', areaHa: 8 }
  });

  // lotes
  const loteRecria = await prisma.lot.create({
    data: {
      propertyId: prop1.id,
      name: 'Recria 01',
      category: LotCategory.RECRIA,
      headcount: 20,
      avgWeightKg: 230,
      startDate: new Date(),
      status: LotStatus.ATIVO
    }
  });

  const loteEngorda = await prisma.lot.create({
    data: {
      propertyId: prop2.id,
      name: 'Engorda 01',
      category: LotCategory.ENGORDA,
      headcount: 15,
      avgWeightKg: 340,
      startDate: new Date(),
      status: LotStatus.ATIVO
    }
  });

  // pesagens
  await prisma.weighingEvent.createMany({
    data: [
      { lotId: loteRecria.id, date: new Date(), headcount: 20, avgWeightKg: 235, notes: 'entrada' },
      { lotId: loteRecria.id, date: new Date(Date.now() + 3 * 864e5), headcount: 20, avgWeightKg: 242, notes: 'controle' },
      { lotId: loteEngorda.id, date: new Date(), headcount: 15, avgWeightKg: 342 }
    ]
  });

  // sanidade
  await prisma.healthEvent.create({
    data: {
      lotId: loteRecria.id,
      date: new Date(),
      type: HealthType.VACINA,
      product: 'Aftosa XYZ',
      dose: '5 mL/animal',
      costTotal: 120
    }
  });

  // alimentação
  await prisma.feedEvent.create({
    data: {
      lotId: loteRecria.id,
      date: new Date(),
      description: 'Sal mineral 30 dias',
      qtyPerHeadKg: 0.1,
      costTotal: 200
    }
  });

  // movimentações (venda parcial do lote recria)
  await prisma.movement.create({
    data: {
      propertyId: prop1.id,
      type: MovementType.VENDA,
      date: new Date(),
      headcount: 5,
      avgWeightKg: 245,
      totalPrice: 18000,
      counterparty: 'Frigorífico XPTO',
      notes: 'Venda de 5 cabeças',
      fromLotId: loteRecria.id
    }
  });

  // ajusta headcount do lote recria após a venda
  await prisma.lot.update({
    where: { id: loteRecria.id },
    data: { headcount: 15, avgWeightKg: 240 }
  });

  // finanças
  await prisma.financeEntry.createMany({
    data: [
      { propertyId: prop1.id, lotId: loteRecria.id, date: new Date(), type: FinanceType.DESPESA, category: 'Sanidade', amount: 120, description: 'Vacina aftosa' },
      { propertyId: prop1.id, lotId: loteRecria.id, date: new Date(), type: FinanceType.DESPESA, category: 'Alimentação', amount: 200, description: 'Sal mineral' },
      { propertyId: prop1.id, lotId: loteRecria.id, date: new Date(), type: FinanceType.RECEITA, category: 'Venda de gado', amount: 18000, description: 'Venda 5 cabeças' }
    ]
  });

  console.log('Seed OK: usuário demo + 2 propriedades + 2 lotes + eventos.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
