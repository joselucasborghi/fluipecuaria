'use client';

import { useEffect, useMemo } from 'react';

import { useAuth } from './auth-provider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

export function PropertySelector() {
  const { user, selectedPropertyId, setSelectedPropertyId } = useAuth();

  const properties = useMemo(() => user?.properties ?? [], [user]);

  useEffect(() => {
    if (!selectedPropertyId && properties.length > 0) {
      setSelectedPropertyId(properties[0].id);
    }
  }, [properties, selectedPropertyId, setSelectedPropertyId]);

  if (!properties.length) {
    return null;
  }

  return (
    <Select value={selectedPropertyId ?? undefined} onValueChange={(value) => setSelectedPropertyId(value)}>
      <SelectTrigger className="w-full min-w-[200px] sm:w-72">
        <SelectValue placeholder="Selecione uma propriedade" />
      </SelectTrigger>
      <SelectContent>
        {properties.map((property) => (
          <SelectItem key={property.id} value={property.id}>
            {property.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
