"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt = __importStar(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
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
            category: client_1.LotCategory.RECRIA,
            headcount: 20,
            avgWeightKg: 230,
            startDate: new Date(),
            status: client_1.LotStatus.ATIVO
        }
    });
    const loteEngorda = await prisma.lot.create({
        data: {
            propertyId: prop2.id,
            name: 'Engorda 01',
            category: client_1.LotCategory.ENGORDA,
            headcount: 15,
            avgWeightKg: 340,
            startDate: new Date(),
            status: client_1.LotStatus.ATIVO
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
            type: client_1.HealthType.VACINA,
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
            type: client_1.MovementType.VENDA,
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
            { propertyId: prop1.id, lotId: loteRecria.id, date: new Date(), type: client_1.FinanceType.DESPESA, category: 'Sanidade', amount: 120, description: 'Vacina aftosa' },
            { propertyId: prop1.id, lotId: loteRecria.id, date: new Date(), type: client_1.FinanceType.DESPESA, category: 'Alimentação', amount: 200, description: 'Sal mineral' },
            { propertyId: prop1.id, lotId: loteRecria.id, date: new Date(), type: client_1.FinanceType.RECEITA, category: 'Venda de gado', amount: 18000, description: 'Venda 5 cabeças' }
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
