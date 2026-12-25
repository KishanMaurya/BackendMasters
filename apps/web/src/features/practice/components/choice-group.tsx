'use client';

import { useId } from 'react';
import { buttonVariants } from '@/components/ui/button-variants';

/** A row of buttons where one is always chosen. */
export function ChoiceGroup<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string; disabled?: boolean }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
      <span id={id} className="w-20 shrink-0 font-mono text-xs text-muted-foreground">
        {label}
      </span>
      <div role="group" aria-labelledby={id} className="flex flex-wrap gap-1">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
            className={buttonVariants({ variant: option.value === value ? 'secondary' : 'ghost' })}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
