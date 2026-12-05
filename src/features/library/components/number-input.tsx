import type { ComponentProps } from 'react';

import { Input } from '@/components/ui/input';

interface NumberInputProps extends Omit<ComponentProps<typeof Input>, 'value' | 'onChange' | 'type'> {
  value: number | undefined;
  onChange: (value: number) => void;
}

/** Numeric input that hands a real number to React Hook Form (blank → NaN so "required" rules fire). */
export function NumberInput({ value, onChange, ...rest }: NumberInputProps) {
  return (
    <Input
      type="number"
      inputMode="decimal"
      value={value === undefined || Number.isNaN(value) ? '' : value}
      onChange={(e) => onChange(e.target.value === '' ? Number.NaN : e.target.valueAsNumber)}
      {...rest}
    />
  );
}
