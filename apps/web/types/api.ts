export interface HeadcountByProperty {
  propertyId: string;
  name: string;
  headcount: number;
}

export interface OverviewTotals {
  totalHeadcount: number;
  propertyCount: number;
  mortalityRate: number;
  totalExpense: number;
  totalRevenue: number;
}

export interface LotGmd {
  lotId: string;
  lotName: string;
  propertyId: string;
  propertyName: string;
  gmd: number | null;
}

export interface CostPerArrobaItem {
  propertyId: string;
  propertyName: string;
  costPerArroba: number | null;
  costPerHeadFallback: number | null;
}

export interface OverviewReportResponse {
  headcountByProperty: HeadcountByProperty[];
  totals: OverviewTotals;
  gmdByLot: LotGmd[];
  costPerArroba: CostPerArrobaItem[];
}

export interface PropertyWithLots {
  id: string;
  name: string;
  city?: string | null;
  state?: string | null;
  areaHa?: number | null;
  createdAt: string;
  lots: LotSummary[];
  totalLots?: number;
  headcount?: number;
  totalDespesa?: number;
  totalReceita?: number;
}

export interface LotSummary {
  id: string;
  name: string;
  category: string;
  headcount: number;
  avgWeightKg: number;
  status: string;
  startDate: string;
  propertyId: string;
}

export interface LotDetail extends LotSummary {
  notes?: string | null;
  property: {
    id: string;
    name: string;
  };
  weighings: Array<{
    id: string;
    date: string;
    headcount: number;
    avgWeightKg: number;
    notes?: string | null;
  }>;
  healthEvents: Array<{
    id: string;
    date: string;
    type: string;
    product: string;
    dose?: string | null;
    costTotal?: number | null;
    notes?: string | null;
  }>;
  feedEvents: Array<{
    id: string;
    date: string;
    description: string;
    qtyPerHeadKg?: number | null;
    costTotal?: number | null;
    notes?: string | null;
  }>;
  movementsIn: Array<{
    id: string;
    type: string;
    date: string;
    headcount: number;
    avgWeightKg: number;
    counterparty?: string | null;
    totalPrice?: number | null;
  }>;
  movementsOut: Array<{
    id: string;
    type: string;
    date: string;
    headcount: number;
    avgWeightKg: number;
    counterparty?: string | null;
    totalPrice?: number | null;
  }>;
  finances: Array<{
    id: string;
    date: string;
    type: string;
    category: string;
    amount: number;
    notes?: string | null;
  }>;
}

export interface FinanceEntryPayload {
  date: string;
  type: 'DESPESA' | 'RECEITA';
  category: string;
  description?: string;
  amount: number;
  lotId?: string;
  notes?: string;
}

export interface WeighingPayload {
  date: string;
  headcount: number;
  avgWeightKg: number;
  notes?: string;
}

export interface HealthPayload {
  date: string;
  type: 'VACINA' | 'VERMIFUGO' | 'TRATAMENTO';
  product: string;
  dose?: string;
  costTotal?: number;
  notes?: string;
}

export interface FeedPayload {
  date: string;
  description: string;
  qtyPerHeadKg?: number;
  costTotal?: number;
  notes?: string;
}

export interface MovementTransferPayload {
  fromLotId: string;
  toLotId: string;
  date: string;
  headcount: number;
  avgWeightKg: number;
  notes?: string;
}

export interface MovementPurchasePayload {
  propertyId: string;
  lotId: string;
  date: string;
  headcount: number;
  avgWeightKg: number;
  totalPrice: number;
  counterparty?: string;
  notes?: string;
}

export interface MovementSalePayload extends MovementPurchasePayload {}

export interface MovementDeathPayload {
  lotId: string;
  date: string;
  headcount: number;
  avgWeightKg: number;
  notes?: string;
}
