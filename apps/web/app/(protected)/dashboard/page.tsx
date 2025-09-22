'use client';

import { useQuery } from '@tanstack/react-query';

import { KpiCard } from '../../../components/kpi-card';
import { useAuth } from '../../../components/auth-provider';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Spinner } from '../../../components/ui/spinner';
import type { OverviewReportResponse } from '../../../types/api';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const percentage = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
const number = new Intl.NumberFormat('pt-BR');

export default function DashboardPage() {
  const { apiFetch, selectedPropertyId, user } = useAuth();

  const hasProperties = (user?.properties.length ?? 0) > 0;

  const { data, isLoading, isError } = useQuery<OverviewReportResponse>({
    queryKey: ['overview', selectedPropertyId ?? 'none'],
    enabled: hasProperties && !!selectedPropertyId,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedPropertyId) {
        params.set('propertyId', selectedPropertyId);
      }
      const query = params.toString();
      const response = await apiFetch(`/v1/reports/overview${query ? `?${query}` : ''}`);
      if (!response.ok) {
        throw new Error('Falha ao carregar relatório');
      }
      return (await response.json()) as OverviewReportResponse;
    }
  });

  if (!hasProperties) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
        <h2 className="text-xl font-semibold">Comece cadastrando sua primeira propriedade</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Utilize o menu "Propriedades" para criar uma fazenda, depois registre um lote e comece a lançar
          pesagens, manejos e movimentações.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return <Spinner label="Carregando indicadores..." />;
  }

  if (isError || !data) {
    return <p className="text-sm text-destructive">Não foi possível carregar os indicadores do dashboard.</p>;
  }

  const activeProperty = user?.properties.find((property) => property.id === selectedPropertyId);
  const contextLabel = activeProperty ? `Propriedade ${activeProperty.name}` : 'Todas as propriedades';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Resumo geral</h2>
        <p className="text-sm text-muted-foreground">Indicadores considerando {contextLabel}.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard title="Cabeças ativas" value={number.format(data.totals.totalHeadcount)} />
        <KpiCard
          title="Receitas"
          value={currency.format(data.totals.totalRevenue)}
          description="Período completo selecionado"
        />
        <KpiCard
          title="Despesas"
          value={currency.format(data.totals.totalExpense)}
          description="Inclui manejo, alimentação e compras"
        />
        <KpiCard
          title="Mortalidade"
          value={percentage.format(data.totals.mortalityRate)}
          description="Animais perdidos sobre o rebanho"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Cabeças por propriedade</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.headcountByProperty.map((property) => (
              <div key={property.propertyId} className="flex items-center justify-between rounded-md border p-3">
                <div>
                  <p className="text-sm font-medium">{property.name}</p>
                  <p className="text-xs text-muted-foreground">Cabeças ativas</p>
                </div>
                <span className="text-lg font-semibold">{number.format(property.headcount)}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Custo por arroba / cabeça</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.costPerArroba.map((item) => (
              <div key={item.propertyId} className="flex items-center justify-between rounded-md bg-muted p-3">
                <div>
                  <p className="text-sm font-medium">{item.propertyName}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.costPerArroba
                      ? `Rendimento: ${currency.format(item.costPerArroba)}/@`
                      : item.costPerHeadFallback
                        ? `Sem vendas no período. Custo por cabeça ${currency.format(item.costPerHeadFallback)}`
                        : 'Sem dados suficientes.'}
                  </p>
                </div>
                <span className="text-lg font-semibold">
                  {item.costPerArroba
                    ? currency.format(item.costPerArroba)
                    : item.costPerHeadFallback
                      ? currency.format(item.costPerHeadFallback)
                      : '—'}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Ganho médio diário (GMD) por lote</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.gmdByLot.map((lot) => (
            <div key={lot.lotId} className="rounded-md border p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold">{lot.lotName}</p>
                  <p className="text-xs text-muted-foreground">{lot.propertyName}</p>
                </div>
                <span className="text-sm font-medium">
                  {lot.gmd !== null ? `${lot.gmd.toFixed(2)} kg/dia` : 'Sem dados'}
                </span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
