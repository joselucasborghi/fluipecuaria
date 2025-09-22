'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { EventTable } from '../../../../components/event-table';
import { useAuth } from '../../../../components/auth-provider';
import { Button } from '../../../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../../components/ui/dialog';
import { Input } from '../../../../components/ui/input';
import { Label } from '../../../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../../components/ui/select';
import { Spinner } from '../../../../components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../../components/ui/tabs';
import { Textarea } from '../../../../components/ui/textarea';
import { Badge } from '../../../../components/ui/badge';
import { cn } from '../../../../lib/utils';
import type {
  FeedPayload,
  HealthPayload,
  LotDetail,
  LotSummary,
  MovementDeathPayload,
  MovementPurchasePayload,
  MovementSalePayload,
  MovementTransferPayload,
  PropertyWithLots,
  WeighingPayload
} from '../../../../types/api';

const dateFormat = new Intl.DateTimeFormat('pt-BR');
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

const weighingSchema = z.object({
  date: z.string(),
  headcount: z.number().min(0),
  avgWeightKg: z.number().min(0),
  notes: z.string().optional()
});

const healthSchema = z.object({
  date: z.string(),
  type: z.enum(['VACINA', 'VERMIFUGO', 'TRATAMENTO']),
  product: z.string().min(1),
  dose: z.string().optional(),
  costTotal: z.number().optional(),
  notes: z.string().optional()
});

const feedSchema = z.object({
  date: z.string(),
  description: z.string().min(1),
  qtyPerHeadKg: z.number().optional(),
  costTotal: z.number().optional(),
  notes: z.string().optional()
});

const transferSchema = z.object({
  toLotId: z.string(),
  date: z.string(),
  headcount: z.number().min(1),
  avgWeightKg: z.number().min(0),
  notes: z.string().optional()
});

const movementSchema = z.object({
  date: z.string(),
  headcount: z.number().min(1),
  avgWeightKg: z.number().min(0),
  totalPrice: z.number().min(0),
  counterparty: z.string().optional(),
  notes: z.string().optional()
});

const deathSchema = z.object({
  date: z.string(),
  headcount: z.number().min(1),
  avgWeightKg: z.number().min(0),
  notes: z.string().optional()
});

type WeighingFormValues = z.infer<typeof weighingSchema>;
type HealthFormValues = z.infer<typeof healthSchema>;
type FeedFormValues = z.infer<typeof feedSchema>;
type TransferFormValues = z.infer<typeof transferSchema>;
type MovementFormValues = z.infer<typeof movementSchema>;
type DeathFormValues = z.infer<typeof deathSchema>;

type ActionType =
  | 'weighing'
  | 'health'
  | 'feed'
  | 'transfer'
  | 'purchase'
  | 'sale'
  | 'death';

export default function LotDetailPage() {
  const { lotId } = useParams<{ lotId: string }>();
  const { apiFetch } = useAuth();
  const queryClient = useQueryClient();
  const [action, setAction] = useState<ActionType | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const { data: lot, isLoading, isError } = useQuery<LotDetail>({
    queryKey: ['lot', lotId ?? 'none'],
    enabled: Boolean(lotId),
    queryFn: async () => {
      const response = await apiFetch(`/v1/lots/${lotId}`);
      if (!response.ok) {
        throw new Error('Falha ao carregar o lote');
      }
      return (await response.json()) as LotDetail;
    }
  });

  const { data: propertyLots } = useQuery<LotSummary[]>({
    queryKey: ['propertyLots', lot?.property.id ?? 'none'],
    enabled: Boolean(lot?.property.id),
    queryFn: async () => {
      const propertyId = lot?.property.id;
      if (!propertyId) {
        throw new Error('Propriedade inválida');
      }
      const response = await apiFetch(`/v1/properties/${propertyId}/lots`);
      if (!response.ok) {
        throw new Error('Falha ao carregar lotes do destino');
      }
      return (await response.json()) as LotSummary[];
    }
  });

  const weighingForm = useForm<WeighingFormValues>({
    resolver: zodResolver(weighingSchema),
    defaultValues: {
      date: new Date().toISOString().slice(0, 10),
      headcount: lot?.headcount ?? 0,
      avgWeightKg: lot?.avgWeightKg ?? 0,
      notes: ''
    }
  });

  const healthForm = useForm<HealthFormValues>({
    resolver: zodResolver(healthSchema),
    defaultValues: {
      date: new Date().toISOString().slice(0, 10),
      type: 'VACINA',
      product: '',
      dose: '',
      costTotal: undefined,
      notes: ''
    }
  });

  const feedForm = useForm<FeedFormValues>({
    resolver: zodResolver(feedSchema),
    defaultValues: {
      date: new Date().toISOString().slice(0, 10),
      description: '',
      qtyPerHeadKg: undefined,
      costTotal: undefined,
      notes: ''
    }
  });

  const transferForm = useForm<TransferFormValues>({
    resolver: zodResolver(transferSchema),
    defaultValues: {
      toLotId: '',
      date: new Date().toISOString().slice(0, 10),
      headcount: 1,
      avgWeightKg: lot?.avgWeightKg ?? 0,
      notes: ''
    }
  });

  const purchaseForm = useForm<MovementFormValues>({
    resolver: zodResolver(movementSchema),
    defaultValues: {
      date: new Date().toISOString().slice(0, 10),
      headcount: 1,
      avgWeightKg: lot?.avgWeightKg ?? 0,
      totalPrice: 0,
      counterparty: '',
      notes: ''
    }
  });

  const saleForm = useForm<MovementFormValues>({
    resolver: zodResolver(movementSchema),
    defaultValues: {
      date: new Date().toISOString().slice(0, 10),
      headcount: 1,
      avgWeightKg: lot?.avgWeightKg ?? 0,
      totalPrice: 0,
      counterparty: '',
      notes: ''
    }
  });

  const deathForm = useForm<DeathFormValues>({
    resolver: zodResolver(deathSchema),
    defaultValues: {
      date: new Date().toISOString().slice(0, 10),
      headcount: 1,
      avgWeightKg: lot?.avgWeightKg ?? 0,
      notes: ''
    }
  });

  useEffect(() => {
    if (!lot) return;
    const today = new Date().toISOString().slice(0, 10);
    weighingForm.reset({ date: today, headcount: lot.headcount, avgWeightKg: lot.avgWeightKg, notes: '' });
    healthForm.reset({ date: today, type: 'VACINA', product: '', dose: '', costTotal: undefined, notes: '' });
    feedForm.reset({ date: today, description: '', qtyPerHeadKg: undefined, costTotal: undefined, notes: '' });
    transferForm.reset({ toLotId: '', date: today, headcount: 1, avgWeightKg: lot.avgWeightKg, notes: '' });
    purchaseForm.reset({ date: today, headcount: 1, avgWeightKg: lot.avgWeightKg, totalPrice: 0, counterparty: '', notes: '' });
    saleForm.reset({ date: today, headcount: 1, avgWeightKg: lot.avgWeightKg, totalPrice: 0, counterparty: '', notes: '' });
    deathForm.reset({ date: today, headcount: 1, avgWeightKg: lot.avgWeightKg, notes: '' });
  }, [lot, weighingForm, healthForm, feedForm, transferForm, purchaseForm, saleForm, deathForm]);

  const closeAction = () => {
    setAction(null);
    setModalError(null);
    weighingForm.reset();
    healthForm.reset();
    feedForm.reset();
    transferForm.reset();
    purchaseForm.reset();
    saleForm.reset();
    deathForm.reset();
  };

  const invalidateLot = () => {
    queryClient.invalidateQueries({ queryKey: ['lot', lotId] });
    if (lot) {
      queryClient.invalidateQueries({ queryKey: ['lots', lot.propertyId] });
    }
    queryClient.invalidateQueries({ queryKey: ['overview'] });
  };

  const weighingMutation = useMutation({
    mutationFn: async (payload: WeighingPayload) => {
      const response = await apiFetch(`/v1/lots/${lotId}/weighings`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        throw new Error('Não foi possível registrar a pesagem');
      }
      return response.json();
    },
    onSuccess: () => {
      invalidateLot();
      closeAction();
    },
    onError: (err) => setModalError(err instanceof Error ? err.message : 'Erro inesperado')
  });

  const healthMutation = useMutation({
    mutationFn: async (payload: HealthPayload) => {
      const response = await apiFetch(`/v1/lots/${lotId}/health`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        throw new Error('Não foi possível registrar sanidade');
      }
      return response.json();
    },
    onSuccess: () => {
      invalidateLot();
      closeAction();
    },
    onError: (err) => setModalError(err instanceof Error ? err.message : 'Erro inesperado')
  });

  const feedMutation = useMutation({
    mutationFn: async (payload: FeedPayload) => {
      const response = await apiFetch(`/v1/lots/${lotId}/feed`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        throw new Error('Não foi possível registrar alimentação');
      }
      return response.json();
    },
    onSuccess: () => {
      invalidateLot();
      closeAction();
    },
    onError: (err) => setModalError(err instanceof Error ? err.message : 'Erro inesperado')
  });

  const transferMutation = useMutation({
    mutationFn: async (payload: MovementTransferPayload) => {
      const response = await apiFetch('/v1/movements/transfer', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        throw new Error('Não foi possível transferir');
      }
      return response.json();
    },
    onSuccess: () => {
      invalidateLot();
      closeAction();
    },
    onError: (err) => setModalError(err instanceof Error ? err.message : 'Erro inesperado')
  });

  const purchaseMutation = useMutation({
    mutationFn: async (payload: MovementPurchasePayload) => {
      const response = await apiFetch('/v1/movements/purchase', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        throw new Error('Não foi possível registrar a compra');
      }
      return response.json();
    },
    onSuccess: () => {
      invalidateLot();
      closeAction();
    },
    onError: (err) => setModalError(err instanceof Error ? err.message : 'Erro inesperado')
  });

  const saleMutation = useMutation({
    mutationFn: async (payload: MovementSalePayload) => {
      const response = await apiFetch('/v1/movements/sale', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        throw new Error('Não foi possível registrar a venda');
      }
      return response.json();
    },
    onSuccess: () => {
      invalidateLot();
      closeAction();
    },
    onError: (err) => setModalError(err instanceof Error ? err.message : 'Erro inesperado')
  });

  const deathMutation = useMutation({
    mutationFn: async (payload: MovementDeathPayload) => {
      const response = await apiFetch('/v1/movements/death', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        throw new Error('Não foi possível registrar a baixa');
      }
      return response.json();
    },
    onSuccess: () => {
      invalidateLot();
      closeAction();
    },
    onError: (err) => setModalError(err instanceof Error ? err.message : 'Erro inesperado')
  });

  const handleActionSubmit = async () => {
    if (!lot) return;
    try {
      switch (action) {
        case 'weighing': {
          const values = weighingForm.getValues();
          await weighingMutation.mutateAsync({ ...values, headcount: Number(values.headcount), avgWeightKg: Number(values.avgWeightKg) });
          break;
        }
        case 'health': {
          const values = healthForm.getValues();
          await healthMutation.mutateAsync({
            ...values,
            costTotal: values.costTotal ? Number(values.costTotal) : undefined
          });
          break;
        }
        case 'feed': {
          const values = feedForm.getValues();
          await feedMutation.mutateAsync({
            ...values,
            qtyPerHeadKg: values.qtyPerHeadKg ? Number(values.qtyPerHeadKg) : undefined,
            costTotal: values.costTotal ? Number(values.costTotal) : undefined
          });
          break;
        }
        case 'transfer': {
          const values = transferForm.getValues();
          await transferMutation.mutateAsync({
            fromLotId: lot.id,
            ...values,
            headcount: Number(values.headcount),
            avgWeightKg: Number(values.avgWeightKg)
          });
          break;
        }
        case 'purchase': {
          const values = purchaseForm.getValues();
          await purchaseMutation.mutateAsync({
            propertyId: lot.propertyId,
            lotId: lot.id,
            ...values,
            headcount: Number(values.headcount),
            avgWeightKg: Number(values.avgWeightKg),
            totalPrice: Number(values.totalPrice)
          });
          break;
        }
        case 'sale': {
          const values = saleForm.getValues();
          await saleMutation.mutateAsync({
            propertyId: lot.propertyId,
            lotId: lot.id,
            ...values,
            headcount: Number(values.headcount),
            avgWeightKg: Number(values.avgWeightKg),
            totalPrice: Number(values.totalPrice)
          });
          break;
        }
        case 'death': {
          const values = deathForm.getValues();
          await deathMutation.mutateAsync({
            lotId: lot.id,
            ...values,
            headcount: Number(values.headcount),
            avgWeightKg: Number(values.avgWeightKg)
          });
          break;
        }
        default:
          break;
      }
    } catch (error) {
      setModalError(error instanceof Error ? error.message : 'Erro ao salvar');
    }
  };

  const actionIsPending =
    weighingMutation.isPending ||
    healthMutation.isPending ||
    feedMutation.isPending ||
    transferMutation.isPending ||
    purchaseMutation.isPending ||
    saleMutation.isPending ||
    deathMutation.isPending;

  const movements = useMemo(() => {
    if (!lot) return [] as Array<{ type: string; date: string; headcount: number; avgWeightKg: number; totalPrice?: number | null; counterparty?: string | null }>;
    return [...lot.movementsOut, ...lot.movementsIn].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [lot]);

  if (isLoading) {
    return <Spinner label="Carregando lote..." />;
  }

  if (isError || !lot) {
    return <p className="text-sm text-destructive">Não foi possível carregar informações do lote.</p>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-2xl">{lot.name}</CardTitle>
            <p className="text-sm text-muted-foreground">
              {lot.property.name} • {lot.category}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Badge variant="outline">Cabeças: {lot.headcount}</Badge>
            <Badge variant="outline">Peso médio: {lot.avgWeightKg.toFixed(1)} kg</Badge>
            <Badge variant="outline">Status: {lot.status}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button size="sm" onClick={() => setAction('weighing')}>
              + Pesagem
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setAction('health')}>
              + Sanidade
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setAction('feed')}>
              + Alimentação
            </Button>
            <Button size="sm" variant="outline" onClick={() => setAction('transfer')}>
              Transferir
            </Button>
            <Button size="sm" variant="outline" onClick={() => setAction('purchase')}>
              Compra
            </Button>
            <Button size="sm" variant="outline" onClick={() => setAction('sale')}>
              Venda
            </Button>
            <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setAction('death')}>
              Morte
            </Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="weighings">
        <TabsList>
          <TabsTrigger value="weighings">Pesagens</TabsTrigger>
          <TabsTrigger value="health">Sanidade</TabsTrigger>
          <TabsTrigger value="feed">Alimentação</TabsTrigger>
          <TabsTrigger value="movements">Movimentações</TabsTrigger>
          <TabsTrigger value="finances">Finanças</TabsTrigger>
        </TabsList>
        <TabsContent value="weighings">
          <EventTable
            data={lot.weighings}
            emptyMessage="Nenhuma pesagem registrada ainda."
            columns={[
              { header: 'Data', render: (row) => dateFormat.format(new Date(row.date)) },
              { header: 'Cabeças', render: (row) => row.headcount },
              { header: 'Peso médio', render: (row) => `${row.avgWeightKg.toFixed(1)} kg` },
              { header: 'Notas', render: (row) => row.notes ?? '—' }
            ]}
          />
        </TabsContent>
        <TabsContent value="health">
          <EventTable
            data={lot.healthEvents}
            emptyMessage="Nenhum manejo sanitário cadastrado."
            columns={[
              { header: 'Data', render: (row) => dateFormat.format(new Date(row.date)) },
              { header: 'Tipo', render: (row) => row.type },
              { header: 'Produto', render: (row) => row.product },
              { header: 'Custo', render: (row) => (row.costTotal ? currency.format(row.costTotal) : '—') },
              { header: 'Notas', render: (row) => row.notes ?? '—' }
            ]}
          />
        </TabsContent>
        <TabsContent value="feed">
          <EventTable
            data={lot.feedEvents}
            emptyMessage="Nenhum evento de alimentação registrado."
            columns={[
              { header: 'Data', render: (row) => dateFormat.format(new Date(row.date)) },
              { header: 'Descrição', render: (row) => row.description },
              { header: 'Qtd/animal', render: (row) => (row.qtyPerHeadKg ? `${row.qtyPerHeadKg} kg` : '—') },
              { header: 'Custo', render: (row) => (row.costTotal ? currency.format(row.costTotal) : '—') },
              { header: 'Notas', render: (row) => row.notes ?? '—' }
            ]}
          />
        </TabsContent>
        <TabsContent value="movements">
          <EventTable
            data={movements}
            emptyMessage="Nenhuma movimentação registrada."
            columns={[
              { header: 'Data', render: (row) => dateFormat.format(new Date(row.date)) },
              { header: 'Tipo', render: (row) => row.type },
              { header: 'Cabeças', render: (row) => row.headcount },
              { header: 'Peso médio', render: (row) => `${row.avgWeightKg.toFixed(1)} kg` },
              { header: 'Contraparte', render: (row) => row.counterparty ?? '—' },
              {
                header: 'Valor',
                render: (row) => (row.totalPrice ? currency.format(row.totalPrice) : '—')
              }
            ]}
          />
        </TabsContent>
        <TabsContent value="finances">
          <EventTable
            data={lot.finances}
            emptyMessage="Nenhum lançamento financeiro vinculado."
            columns={[
              { header: 'Data', render: (row) => dateFormat.format(new Date(row.date)) },
              { header: 'Tipo', render: (row) => row.type },
              { header: 'Categoria', render: (row) => row.category },
              { header: 'Valor', render: (row) => currency.format(row.amount) },
              { header: 'Notas', render: (row) => row.notes ?? '—' }
            ]}
          />
        </TabsContent>
      </Tabs>

      <Dialog open={action !== null} onOpenChange={(value) => (!value ? closeAction() : null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{getDialogTitle(action)}</DialogTitle>
            <DialogDescription>Preencha os dados para registrar o evento.</DialogDescription>
          </DialogHeader>
          {renderActionForm({
            action,
            lot,
            propertyLots,
            weighingForm,
            healthForm,
            feedForm,
            transferForm,
            purchaseForm,
            saleForm,
            deathForm
          })}
          {modalError ? <p className="text-sm text-destructive">{modalError}</p> : null}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={closeAction}>
              Cancelar
            </Button>
            <Button disabled={actionIsPending} onClick={handleActionSubmit}>
              {actionIsPending ? 'Salvando...' : 'Salvar' }
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function getDialogTitle(action: ActionType | null) {
  switch (action) {
    case 'weighing':
      return 'Registrar pesagem';
    case 'health':
      return 'Registrar manejo sanitário';
    case 'feed':
      return 'Registrar alimentação';
    case 'transfer':
      return 'Transferir animais';
    case 'purchase':
      return 'Registrar compra';
    case 'sale':
      return 'Registrar venda';
    case 'death':
      return 'Registrar morte/baixa';
    default:
      return '';
  }
}

interface RenderFormProps {
  action: ActionType | null;
  lot: LotDetail | undefined;
  propertyLots: LotSummary[] | undefined;
  weighingForm: UseFormReturn<WeighingFormValues>;
  healthForm: UseFormReturn<HealthFormValues>;
  feedForm: UseFormReturn<FeedFormValues>;
  transferForm: UseFormReturn<TransferFormValues>;
  purchaseForm: UseFormReturn<MovementFormValues>;
  saleForm: UseFormReturn<MovementFormValues>;
  deathForm: UseFormReturn<DeathFormValues>;
}

function renderActionForm({
  action,
  lot,
  propertyLots,
  weighingForm,
  healthForm,
  feedForm,
  transferForm,
  purchaseForm,
  saleForm,
  deathForm
}: RenderFormProps) {
  switch (action) {
    case 'weighing':
      return (
        <form className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="date">Data</Label>
              <Input id="date" type="date" {...weighingForm.register('date')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="headcount">Cabeças</Label>
              <Input id="headcount" type="number" {...weighingForm.register('headcount', { valueAsNumber: true })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="avgWeightKg">Peso médio (kg)</Label>
              <Input id="avgWeightKg" type="number" step="0.1" {...weighingForm.register('avgWeightKg', { valueAsNumber: true })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notas</Label>
            <Textarea id="notes" rows={3} {...weighingForm.register('notes')} />
          </div>
        </form>
      );
    case 'health':
      return (
        <form className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="healthDate">Data</Label>
              <Input id="healthDate" type="date" {...healthForm.register('date')} />
            </div>
            <div className="space-y-2">
              <Label>Tipo</Label>
              <Select value={healthForm.watch('type')} onValueChange={(value) => healthForm.setValue('type', value as HealthPayload['type'])}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="VACINA">Vacina</SelectItem>
                  <SelectItem value="VERMIFUGO">Vermífugo</SelectItem>
                  <SelectItem value="TRATAMENTO">Tratamento</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="product">Produto</Label>
            <Input id="product" {...healthForm.register('product')} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="dose">Dose</Label>
              <Input id="dose" placeholder="Ex: 10 mL" {...healthForm.register('dose')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="costTotal">Custo total</Label>
              <Input id="costTotal" type="number" step="0.01" {...healthForm.register('costTotal', { valueAsNumber: true })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="healthNotes">Notas</Label>
            <Textarea id="healthNotes" rows={3} {...healthForm.register('notes')} />
          </div>
        </form>
      );
    case 'feed':
      return (
        <form className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="feedDate">Data</Label>
              <Input id="feedDate" type="date" {...feedForm.register('date')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Input id="description" {...feedForm.register('description')} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="qtyPerHeadKg">Qtd/animal (kg)</Label>
              <Input id="qtyPerHeadKg" type="number" step="0.01" {...feedForm.register('qtyPerHeadKg', { valueAsNumber: true })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="costTotalFeed">Custo total</Label>
              <Input id="costTotalFeed" type="number" step="0.01" {...feedForm.register('costTotal', { valueAsNumber: true })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="feedNotes">Notas</Label>
            <Textarea id="feedNotes" rows={3} {...feedForm.register('notes')} />
          </div>
        </form>
      );
    case 'transfer':
      return (
        <form className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="toLotId">Lote destino</Label>
            <Select
              value={transferForm.watch('toLotId') || undefined}
              onValueChange={(value) => transferForm.setValue('toLotId', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o lote" />
              </SelectTrigger>
              <SelectContent>
                {(propertyLots ?? [])
                  .filter((lotOption) => lotOption.id !== lot?.id)
                  .map((lotOption) => (
                    <SelectItem key={lotOption.id} value={lotOption.id}>
                      {lotOption.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="transferDate">Data</Label>
              <Input id="transferDate" type="date" {...transferForm.register('date')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="transferHeadcount">Cabeças</Label>
              <Input id="transferHeadcount" type="number" {...transferForm.register('headcount', { valueAsNumber: true })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="transferWeight">Peso médio</Label>
              <Input id="transferWeight" type="number" step="0.1" {...transferForm.register('avgWeightKg', { valueAsNumber: true })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="transferNotes">Notas</Label>
            <Textarea id="transferNotes" rows={3} {...transferForm.register('notes')} />
          </div>
        </form>
      );
    case 'purchase':
    case 'sale':
      return (
        <form className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="movementDate">Data</Label>
              <Input id="movementDate" type="date" {...(action === 'purchase' ? purchaseForm.register('date') : saleForm.register('date'))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="movementHeadcount">Cabeças</Label>
              <Input
                id="movementHeadcount"
                type="number"
                {...(action === 'purchase'
                  ? purchaseForm.register('headcount', { valueAsNumber: true })
                  : saleForm.register('headcount', { valueAsNumber: true }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="movementWeight">Peso médio</Label>
              <Input
                id="movementWeight"
                type="number"
                step="0.1"
                {...(action === 'purchase'
                  ? purchaseForm.register('avgWeightKg', { valueAsNumber: true })
                  : saleForm.register('avgWeightKg', { valueAsNumber: true }))}
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="movementPrice">Valor total</Label>
              <Input
                id="movementPrice"
                type="number"
                step="0.01"
                {...(action === 'purchase'
                  ? purchaseForm.register('totalPrice', { valueAsNumber: true })
                  : saleForm.register('totalPrice', { valueAsNumber: true }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="movementCounterparty">Contraparte</Label>
              <Input
                id="movementCounterparty"
                {...(action === 'purchase' ? purchaseForm.register('counterparty') : saleForm.register('counterparty'))}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="movementNotes">Notas</Label>
            <Textarea
              id="movementNotes"
              rows={3}
              {...(action === 'purchase' ? purchaseForm.register('notes') : saleForm.register('notes'))}
            />
          </div>
        </form>
      );
    case 'death':
      return (
        <form className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="deathDate">Data</Label>
              <Input id="deathDate" type="date" {...deathForm.register('date')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="deathHeadcount">Cabeças</Label>
              <Input id="deathHeadcount" type="number" {...deathForm.register('headcount', { valueAsNumber: true })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="deathWeight">Peso médio</Label>
              <Input id="deathWeight" type="number" step="0.1" {...deathForm.register('avgWeightKg', { valueAsNumber: true })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="deathNotes">Notas</Label>
            <Textarea id="deathNotes" rows={3} {...deathForm.register('notes')} />
          </div>
        </form>
      );
    default:
      return null;
  }
}
