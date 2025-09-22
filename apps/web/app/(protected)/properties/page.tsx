'use client';

import { propertySchema } from '@flui/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '../../../components/auth-provider';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../components/ui/dialog';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Spinner } from '../../../components/ui/spinner';
import type { PropertyWithLots } from '../../../types/api';

const formSchema = propertySchema.omit({ id: true });

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

type FormValues = z.infer<typeof formSchema>;

export default function PropertiesPage() {
  const { apiFetch } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PropertyWithLots | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery<PropertyWithLots[]>({
    queryKey: ['properties'],
    queryFn: async () => {
      const response = await apiFetch('/v1/properties');
      if (!response.ok) {
        throw new Error('Falha ao carregar propriedades');
      }
      return (await response.json()) as PropertyWithLots[];
    }
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      city: '',
      state: '',
      areaHa: undefined
    }
  });

  const resetForm = () => {
    form.reset({ name: '', city: '', state: '', areaHa: undefined });
    setEditing(null);
    setError(null);
  };

  const createMutation = useMutation({
    mutationFn: async (values: FormValues) => {
      const payload = {
        ...values,
        areaHa: values.areaHa ? Number(values.areaHa) : undefined
      };
      const response = await apiFetch('/v1/properties', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        throw new Error('Não foi possível criar a propriedade');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      resetForm();
      setOpen(false);
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Erro inesperado')
  });

  const updateMutation = useMutation({
    mutationFn: async (values: FormValues) => {
      if (!editing) return;
      const payload = {
        ...values,
        areaHa: values.areaHa ? Number(values.areaHa) : undefined
      };
      const response = await apiFetch(`/v1/properties/${editing.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        throw new Error('Não foi possível atualizar a propriedade');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      resetForm();
      setOpen(false);
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Erro inesperado')
  });

  const deleteMutation = useMutation({
    mutationFn: async (propertyId: string) => {
      const response = await apiFetch(`/v1/properties/${propertyId}`, { method: 'DELETE' });
      if (!response.ok) {
        throw new Error('Não foi possível remover a propriedade. Verifique se existem lotes ou finanças vinculados.');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Erro ao remover')
  });

  const onSubmit = form.handleSubmit(async (values) => {
    if (editing) {
      await updateMutation.mutateAsync(values);
    } else {
      await createMutation.mutateAsync(values);
    }
  });

  const openCreate = () => {
    setEditing(null);
    resetForm();
    setOpen(true);
  };

  const openEdit = (property: PropertyWithLots) => {
    setEditing(property);
    form.reset({
      name: property.name,
      city: property.city ?? '',
      state: property.state ?? '',
      areaHa: property.areaHa ?? undefined
    });
    setError(null);
    setOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Propriedades</h2>
          <p className="text-sm text-muted-foreground">Cadastre suas fazendas e organize os lotes por propriedade.</p>
        </div>
        <Button onClick={openCreate}>Nova propriedade</Button>
      </div>

      {isLoading ? (
        <Spinner label="Carregando propriedades..." />
      ) : isError ? (
        <p className="text-sm text-destructive">Não foi possível carregar as propriedades.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {data?.map((property) => (
            <Card key={property.id} className="flex flex-col">
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">{property.name}</CardTitle>
                  <p className="text-xs text-muted-foreground">
                    {[property.city, property.state].filter(Boolean).join(' • ') || 'Localidade não informada'}
                  </p>
                </div>
                <span className="text-xs text-muted-foreground">{property.areaHa ? `${property.areaHa} ha` : '—'}</span>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-4">
                <div className="flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium">Lotes</p>
                    <p className="text-muted-foreground">{property.totalLots ?? property.lots.length}</p>
                  </div>
                  <div>
                    <p className="font-medium">Cabeças</p>
                    <p className="text-muted-foreground">{property.headcount ?? 0}</p>
                  </div>
                  <div>
                    <p className="font-medium">Resultado</p>
                    <p className="text-muted-foreground">
                      Receita {currency.format(property.totalReceita ?? 0)} • Despesa {currency.format(property.totalDespesa ?? 0)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="secondary">
                    <Link href={`/properties/${property.id}/lots`}>Visualizar lotes</Link>
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => openEdit(property)}>
                    Editar
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => deleteMutation.mutate(property.id)}
                  >
                    Remover
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={open}
        onOpenChange={(value) => {
          setOpen(value);
          if (!value) resetForm();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar propriedade' : 'Nova propriedade'}</DialogTitle>
            <DialogDescription>Informe os dados básicos da propriedade.</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={onSubmit}>
            <div className="space-y-2">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" placeholder="Fazenda Boa Vista" {...form.register('name')} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="city">Cidade</Label>
                <Input id="city" {...form.register('city')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="state">Estado</Label>
                <Input id="state" {...form.register('state')} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="areaHa">Área (ha)</Label>
              <Input id="areaHa" type="number" step="0.1" {...form.register('areaHa', { valueAsNumber: true })} />
            </div>
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button disabled={createMutation.isPending || updateMutation.isPending} type="submit">
                {editing
                  ? updateMutation.isPending
                    ? 'Salvando...'
                    : 'Salvar alterações'
                  : createMutation.isPending
                    ? 'Criando...'
                    : 'Criar propriedade'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
