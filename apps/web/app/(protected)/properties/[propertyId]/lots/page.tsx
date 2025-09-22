'use client';

import { LotCategory, lotSchema } from '@flui/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { LotCard } from '../../../../../components/lot-card';
import { useAuth } from '../../../../../components/auth-provider';
import { Button } from '../../../../../components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../../../components/ui/dialog';
import { Input } from '../../../../../components/ui/input';
import { Label } from '../../../../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../../../components/ui/select';
import { Spinner } from '../../../../../components/ui/spinner';
import { Textarea } from '../../../../../components/ui/textarea';
import type { LotSummary, PropertyWithLots } from '../../../../../types/api';

const formSchema = lotSchema
  .omit({ id: true, propertyId: true, status: true })
  .extend({
    startDate: z.string()
  });

type FormValues = z.infer<typeof formSchema>;

export default function PropertyLotsPage() {
  const { propertyId } = useParams<{ propertyId: string }>();
  const { apiFetch, user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const propertyInfo = useMemo(() => user?.properties.find((property) => property.id === propertyId) ?? null, [propertyId, user]);

  const { data: property, isLoading } = useQuery<PropertyWithLots>({
    queryKey: ['property', propertyId ?? 'none'],
    enabled: Boolean(propertyId),
    queryFn: async () => {
      const response = await apiFetch(`/v1/properties/${propertyId}`);
      if (!response.ok) {
        throw new Error('Falha ao carregar a propriedade');
      }
      return (await response.json()) as PropertyWithLots;
    }
  });

  const { data: lots } = useQuery<LotSummary[]>({
    queryKey: ['lots', propertyId ?? 'none'],
    enabled: Boolean(propertyId),
    queryFn: async () => {
      const response = await apiFetch(`/v1/properties/${propertyId}/lots`);
      if (!response.ok) {
        throw new Error('Falha ao carregar lotes');
      }
      return (await response.json()) as LotSummary[];
    }
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      category: LotCategory.BEZERRO,
      headcount: 0,
      avgWeightKg: 0,
      startDate: new Date().toISOString().slice(0, 10),
      notes: ''
    }
  });

  const createMutation = useMutation({
    mutationFn: async (values: FormValues) => {
      const payload = {
        ...values,
        headcount: Number(values.headcount),
        avgWeightKg: Number(values.avgWeightKg)
      };
      const response = await apiFetch(`/v1/properties/${propertyId}/lots`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        throw new Error('Não foi possível criar o lote');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lots', propertyId] });
      form.reset();
      setOpen(false);
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Erro inesperado')
  });

  const onSubmit = form.handleSubmit(async (values) => {
    await createMutation.mutateAsync(values);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Lotes</h2>
          <p className="text-sm text-muted-foreground">
            {propertyInfo ? propertyInfo.name : 'Propriedade'} • Cadastre lotes e acompanhe os indicadores.
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>Novo lote</Button>
      </div>

      {isLoading ? (
        <Spinner label="Carregando lotes..." />
      ) : lots && lots.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {lots.map((lot) => (
            <LotCard key={lot.id} lot={lot} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Nenhum lote cadastrado por enquanto.</p>
      )}

      <Dialog
        open={open}
        onOpenChange={(value) => {
          setOpen(value);
          if (!value) {
            form.reset();
            setError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo lote</DialogTitle>
            <DialogDescription>Loteia seus animais para acompanhar média de peso e movimentações.</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={onSubmit}>
            <div className="space-y-2">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" {...form.register('name')} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="category">Categoria</Label>
                <Select value={form.watch('category')} onValueChange={(value) => form.setValue('category', value as LotCategory)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(LotCategory).map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="startDate">Início</Label>
                <Input id="startDate" type="date" {...form.register('startDate')} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="headcount">Cabeças</Label>
                <Input id="headcount" type="number" {...form.register('headcount', { valueAsNumber: true })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="avgWeightKg">Peso médio (kg)</Label>
                <Input id="avgWeightKg" type="number" step="0.1" {...form.register('avgWeightKg', { valueAsNumber: true })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Observações</Label>
              <Textarea id="notes" rows={3} {...form.register('notes')} />
            </div>
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button disabled={createMutation.isPending} type="submit">
                {createMutation.isPending ? 'Salvando...' : 'Criar lote'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
