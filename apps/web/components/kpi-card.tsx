import { ReactNode } from 'react';

import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

interface KpiCardProps {
  title: string;
  value: ReactNode;
  description?: string;
}

export function KpiCard({ title, value, description }: KpiCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold">{value}</div>
        {description ? <p className="mt-2 text-sm text-muted-foreground">{description}</p> : null}
      </CardContent>
    </Card>
  );
}
