'use client';

import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';

import { useAuth } from '../../../components/auth-provider';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Spinner } from '../../../components/ui/spinner';
import type { OverviewReportResponse } from '../../../types/api';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const percentage = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
const number = new Intl.NumberFormat('pt-BR');

export default function ReportsPage() {
  const { apiFetch, user, selectedPropertyId } = useAuth();
  const [filters, setFilters] = useState<{ propertyId?: string; from?: string; to?: string }>({});

  const [syncedProperty, setSyncedProperty] = useState(false);

  const { data, isLoading, isError } = useQuery<OverviewReportResponse>({
    queryKey: [
      'reports',
      filters.propertyId ?? 'none',
      filters.from ?? 'none',
      filters.to ?? 'none'
    ],
    enabled: (user?.properties.length ?? 0) > 0,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.propertyId) params.set('propertyId', filters.propertyId);
      if (filters.from) params.set('from', filters.from);
      if (filters.to) params.set('to', filters.to);
      const response = await apiFetch(`/v1/reports/overview${params.size ? `?${params.toString()}` : ''}`);
      if (!response.ok) {
        throw new Error('Falha ao carregar relatório');
      }
      return (await response.json()) as OverviewReportResponse;
    }
  });

  useEffect(() => {
    if (!syncedProperty && selectedPropertyId) {
      setFilters((prev) => ({ ...prev, propertyId: prev.propertyId ?? selectedPropertyId }));
      setSyncedProperty(true);
    }
  }, [selectedPropertyId, syncedProperty]);

  const exportCsv = () => {
    if (!data) return;
    const rows: string[] = [];
    rows.push('Secao,Descricao,Valor');
    data.headcountByProperty.forEach((property) => {
      rows.push(`Cabeças,${property.name},${property.headcount}`);
    });
    rows.push(`Total,Cabeças Totais,${data.totals.totalHeadcount}`);
    data.costPerArroba.forEach((item) => {
      rows.push(
        `Custos,${item.propertyName},${item.costPerArroba ? item.costPerArroba.toFixed(2) : item.costPerHeadFallback?.toFixed(2) ?? '0'}`
      );
    });
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'relatorio-fluipecuaria.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const propertiesOptions = useMemo(() => user?.properties ?? [], [user]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Relatórios</h2>
          <p className="text-sm text-muted-foreground">Filtre por propriedade e intervalo para exportar resultados.</p>
        </div>
        <Button onClick={exportCsv} disabled={!data} variant="outline">
          Exportar CSV
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label>Propriedade</Label>
            <Select
              value={filters.propertyId ?? ''}
              onValueChange={(value) => setFilters((prev) => ({ ...prev, propertyId: value || undefined }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Todas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Todas</SelectItem>
                {propertiesOptions.map((property) => (
                  <SelectItem key={property.id} value={property.id}>
                    {property.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="from">De</Label>
            <Input
              id="from"
              type="date"
              value={filters.from ?? ''}
              onChange={(event) => setFilters((prev) => ({ ...prev, from: event.target.value || undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="to">Até</Label>
            <Input
              id="to"
              type="date"
              value={filters.to ?? ''}
              onChange={(event) => setFilters((prev) => ({ ...prev, to: event.target.value || undefined }))}
            />
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <Spinner label="Carregando relatório..." />
      ) : isError ? (
        <p className="text-sm text-destructive">Não foi possível carregar os dados.</p>
      ) : data ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Cabeças por propriedade</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.headcountByProperty.map((property) => (
                <div key={property.propertyId} className="flex items-center justify-between rounded-md border p-3">
                  <span className="text-sm font-medium">{property.name}</span>
                  <span className="text-sm">{number.format(property.headcount)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between rounded-md bg-muted p-3 font-semibold">
                <span>Total</span>
                <span>{number.format(data.totals.totalHeadcount)}</span>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Receitas x Despesas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span>Receitas</span>
                <span>{currency.format(data.totals.totalRevenue)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Despesas</span>
                <span>{currency.format(data.totals.totalExpense)}</span>
              </div>
              <div className="flex items-center justify-between border-t pt-2 font-semibold">
                <span>Saldo</span>
                <span>{currency.format(data.totals.totalRevenue - data.totals.totalExpense)}</span>
              </div>
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Mortalidade</span>
                <span>{percentage.format(data.totals.mortalityRate)}</span>
              </div>
            </CardContent>
          </Card>
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>GMD por lote</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {data.gmdByLot.map((item) => (
                <div key={item.lotId} className="rounded-md border p-3">
                  <p className="text-sm font-semibold">{item.lotName}</p>
                  <p className="text-xs text-muted-foreground">{item.propertyName}</p>
                  <p className="mt-2 text-sm font-medium">
                    {item.gmd !== null ? `${item.gmd.toFixed(2)} kg/dia` : 'Sem dados suficientes'}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Cadastre propriedades e lotes para gerar relatórios.</p>
      )}
    </div>
  );
}
