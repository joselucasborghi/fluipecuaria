export enum LotCategory {
  BEZERRO = "BEZERRO",
  RECRIA = "RECRIA",
  ENGORDA = "ENGORDA",
  MATRIZ = "MATRIZ"
}

export enum LotStatus {
  ATIVO = "ATIVO",
  ENCERRADO = "ENCERRADO"
}

export enum MovementType {
  COMPRA = "COMPRA",
  VENDA = "VENDA",
  TRANSFERENCIA = "TRANSFERENCIA",
  MORTE = "MORTE",
  AJUSTE = "AJUSTE"
}

export enum HealthType {
  VACINA = "VACINA",
  VERMIFUGO = "VERMIFUGO",
  TRATAMENTO = "TRATAMENTO"
}

export enum FinanceType {
  DESPESA = "DESPESA",
  RECEITA = "RECEITA"
}

export interface AuthTokens {
  accessToken: string;
}

export interface PropertySummary {
  id: string;
  name: string;
  city?: string | null;
  state?: string | null;
  areaHa?: number | null;
  headcount: number;
  lotCount: number;
}

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  properties: PropertySummary[];
  summary: {
    propertyCount: number;
    totalHeadcount: number;
  };
}
