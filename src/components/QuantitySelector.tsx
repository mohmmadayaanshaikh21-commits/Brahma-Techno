import { Minus, Plus } from 'lucide-react';
import { clampQuantityInput } from '../utils/cart';

interface QuantitySelectorProps {
  value: number;
  max: number;
  min?: number;
  disabled?: boolean;
  size?: 'sm' | 'md';
  onChange: (nextQty: number) => void;
  ariaLabelPrefix?: string;
  testId?: string;
}

export function QuantitySelector({
  value,
  max,
  min = 1,
  disabled = false,
  size = 'md',
  onChange,
  ariaLabelPrefix = 'quantity',
  testId,
}: QuantitySelectorProps) {
  const effectiveDisabled = disabled || max <= 0;
  const safeValue = effectiveDisabled ? 0 : Math.max(min, Math.min(max, value));
  const atMin = effectiveDisabled || safeValue <= min;
  const atMax = effectiveDisabled || safeValue >= max;

  const btnSize = size === 'sm' ? 'w-8 h-8' : 'w-10 h-10';
  const inputSize = size === 'sm' ? 'w-10 h-8 text-xs' : 'w-12 h-10 text-sm';

  const handleManualInput = (raw: string) => {
    if (effectiveDisabled) return;
    if (raw.trim() === '') return;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    onChange(clampQuantityInput(parsed, max));
  };

  return (
    <div
      className={`inline-flex items-center border rounded-lg bg-[var(--bt-surface-subtle)] ${
        effectiveDisabled ? 'border-slate-200 opacity-60' : 'border-slate-300'
      }`}
    >
      <button
        type="button"
        disabled={atMin}
        onClick={() => onChange(Math.max(min, safeValue - 1))}
        aria-label={`Decrease ${ariaLabelPrefix}`}
        className={`${btnSize} inline-flex items-center justify-center text-slate-700 hover:bg-[var(--bt-surface-subtle-hover)] disabled:opacity-40 disabled:cursor-not-allowed rounded-l-lg transition-colors cursor-pointer`}
      >
        <Minus className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} aria-hidden="true" />
      </button>

      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={Math.max(min, max)}
        step={1}
        disabled={effectiveDisabled}
        value={effectiveDisabled ? 0 : safeValue}
        onChange={(e) => handleManualInput(e.target.value)}
        aria-label={`Select ${ariaLabelPrefix}`}
        data-testid={testId}
        className={`${inputSize} text-center font-mono font-semibold tabular-nums text-[var(--bt-ink)] bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`}
      />

      <button
        type="button"
        disabled={atMax}
        onClick={() => onChange(Math.min(max, safeValue + 1))}
        aria-label={`Increase ${ariaLabelPrefix}`}
        className={`${btnSize} inline-flex items-center justify-center text-slate-700 hover:bg-[var(--bt-surface-subtle-hover)] disabled:opacity-40 disabled:cursor-not-allowed rounded-r-lg transition-colors cursor-pointer`}
      >
        <Plus className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} aria-hidden="true" />
      </button>
    </div>
  );
}
