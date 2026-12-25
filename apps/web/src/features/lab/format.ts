/** Short rates for tight spaces: 950, 4.8k, 1.2M. */
export function formatRate(rate: number): string {
  if (rate >= 999_500) return `${trim(rate / 1_000_000)}M`;
  if (rate >= 999.5) return `${trim(rate / 1_000)}k`;
  return String(Math.round(rate));
}

function trim(value: number): string {
  return value >= 100 ? String(Math.round(value)) : String(Math.round(value * 10) / 10);
}

/** Never rounds a failing system up to 100%. */
export function formatPercent(share: number): string {
  const percent = share * 100;
  if (percent < 100 && percent > 99) return `${Math.floor(percent * 10) / 10}%`;
  return `${Math.round(percent)}%`;
}
