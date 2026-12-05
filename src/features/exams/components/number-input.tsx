import type { ComponentProps } from 'react';

import { Input } from '@/components/ui/input';

interface NumberInputProps extends Omit<ComponentProps<typeof Input>, 'value' | 'onChange' | 'type'> {
  value: number | null | undefined;
  /** Receives NaN when the field is cleared so Zod can report "required" instead of silently using 0. */
  onChange: (value: number) => void;
}

export function NumberInput({ value, onChange, ...rest }: NumberInputProps) {
  const display = value === undefined || value === null || Number.isNaN(value) ? '' : value;
  return <Input type="number" inputMode="numeric" value={display} onChange={(e) => onChange(e.target.value === '' ? Number.NaN : Number(e.target.value))} {...rest} />;
}
