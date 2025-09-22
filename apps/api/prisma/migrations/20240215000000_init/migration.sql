-- Create required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enums
CREATE TYPE "LotCategory" AS ENUM ('BEZERRO', 'RECRIA', 'ENGORDA', 'MATRIZ');
CREATE TYPE "LotStatus" AS ENUM ('ATIVO', 'ENCERRADO');
CREATE TYPE "MovementType" AS ENUM ('COMPRA', 'VENDA', 'TRANSFERENCIA', 'MORTE', 'AJUSTE');
CREATE TYPE "HealthType" AS ENUM ('VACINA', 'VERMIFUGO', 'TRATAMENTO');
CREATE TYPE "FinanceType" AS ENUM ('DESPESA', 'RECEITA');

-- Tables
CREATE TABLE "User" (
  "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT NOW(),
  CONSTRAINT "User_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "User_email_key" UNIQUE ("email")
);

CREATE TABLE "Property" (
  "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
  "userId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "city" TEXT,
  "state" TEXT,
  "areaHa" DOUBLE PRECISION,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT NOW(),
  CONSTRAINT "Property_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Property_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE
);

CREATE INDEX "Property_userId_idx" ON "Property" ("userId");

CREATE TABLE "Lot" (
  "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
  "propertyId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "category" "LotCategory" NOT NULL,
  "headcount" INTEGER NOT NULL,
  "avgWeightKg" DOUBLE PRECISION NOT NULL,
  "startDate" TIMESTAMP(3) NOT NULL,
  "status" "LotStatus" NOT NULL DEFAULT 'ATIVO',
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT NOW(),
  CONSTRAINT "Lot_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Lot_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE
);

CREATE INDEX "Lot_propertyId_idx" ON "Lot" ("propertyId");

CREATE TABLE "Movement" (
  "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
  "propertyId" UUID,
  "type" "MovementType" NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "headcount" INTEGER NOT NULL,
  "avgWeightKg" DOUBLE PRECISION NOT NULL,
  "fromLotId" UUID,
  "toLotId" UUID,
  "totalPrice" DOUBLE PRECISION,
  "counterparty" TEXT,
  "notes" TEXT,
  CONSTRAINT "Movement_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Movement_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE,
  CONSTRAINT "Movement_fromLotId_fkey" FOREIGN KEY ("fromLotId") REFERENCES "Lot"("id") ON DELETE SET NULL,
  CONSTRAINT "Movement_toLotId_fkey" FOREIGN KEY ("toLotId") REFERENCES "Lot"("id") ON DELETE SET NULL
);

CREATE INDEX "Movement_date_idx" ON "Movement" ("date");
CREATE INDEX "Movement_propertyId_idx" ON "Movement" ("propertyId");

CREATE TABLE "WeighingEvent" (
  "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
  "lotId" UUID NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "headcount" INTEGER NOT NULL,
  "avgWeightKg" DOUBLE PRECISION NOT NULL,
  "notes" TEXT,
  CONSTRAINT "WeighingEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "WeighingEvent_lotId_fkey" FOREIGN KEY ("lotId") REFERENCES "Lot"("id") ON DELETE CASCADE
);

CREATE INDEX "WeighingEvent_lotId_date_idx" ON "WeighingEvent" ("lotId", "date");

CREATE TABLE "HealthEvent" (
  "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
  "lotId" UUID NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "type" "HealthType" NOT NULL,
  "product" TEXT NOT NULL,
  "dose" TEXT,
  "costTotal" DOUBLE PRECISION,
  "notes" TEXT,
  CONSTRAINT "HealthEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "HealthEvent_lotId_fkey" FOREIGN KEY ("lotId") REFERENCES "Lot"("id") ON DELETE CASCADE
);

CREATE INDEX "HealthEvent_lotId_date_idx" ON "HealthEvent" ("lotId", "date");

CREATE TABLE "FeedEvent" (
  "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
  "lotId" UUID NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "description" TEXT NOT NULL,
  "qtyPerHeadKg" DOUBLE PRECISION,
  "costTotal" DOUBLE PRECISION,
  "notes" TEXT,
  CONSTRAINT "FeedEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "FeedEvent_lotId_fkey" FOREIGN KEY ("lotId") REFERENCES "Lot"("id") ON DELETE CASCADE
);

CREATE INDEX "FeedEvent_lotId_date_idx" ON "FeedEvent" ("lotId", "date");

CREATE TABLE "FinanceEntry" (
  "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
  "propertyId" UUID NOT NULL,
  "lotId" UUID,
  "date" TIMESTAMP(3) NOT NULL,
  "type" "FinanceType" NOT NULL,
  "category" TEXT NOT NULL,
  "description" TEXT,
  "amount" DOUBLE PRECISION NOT NULL,
  "notes" TEXT,
  CONSTRAINT "FinanceEntry_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "FinanceEntry_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE,
  CONSTRAINT "FinanceEntry_lotId_fkey" FOREIGN KEY ("lotId") REFERENCES "Lot"("id") ON DELETE SET NULL
);

CREATE INDEX "FinanceEntry_propertyId_date_idx" ON "FinanceEntry" ("propertyId", "date");
CREATE INDEX "FinanceEntry_lotId_date_idx" ON "FinanceEntry" ("lotId", "date");
