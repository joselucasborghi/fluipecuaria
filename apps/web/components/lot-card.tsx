import Link from 'next/link';

import { LotSummary } from '../types/api';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

const formatter = new Intl.DateTimeFormat('pt-BR');

interface LotCardProps {
  lot: LotSummary;
}

export function LotCard({ lot }: LotCardProps) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle className="text-lg">{lot.name}</CardTitle>
          <p className="text-xs text-muted-foreground">Início {formatter.format(new Date(lot.startDate))}</p>
        </div>
        <Badge>{lot.category}</Badge>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <div>
            <p className="font-medium">Cabeças</p>
            <p className="text-muted-foreground">{lot.headcount}</p>
          </div>
          <div>
            <p className="font-medium">Peso médio</p>
            <p className="text-muted-foreground">{lot.avgWeightKg.toFixed(1)} kg</p>
          </div>
          <div>
            <p className="font-medium">Status</p>
            <p className="text-muted-foreground">{lot.status}</p>
          </div>
        </div>
        <Button asChild className="w-full">
          <Link href={`/lots/${lot.id}`}>Detalhes do lote</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
