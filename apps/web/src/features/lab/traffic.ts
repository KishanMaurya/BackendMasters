import type { Traffic } from './simulate';

/** Stops on the traffic slider. Even steps to the eye, from a side project to a large platform. */
export const TRAFFIC_STEPS = [
  100, 200, 400, 650, 1_000, 1_500, 2_400, 4_000, 6_000, 10_000, 15_000, 20_000, 30_000, 50_000,
  75_000, 100_000, 150_000, 200_000,
] as const;

export const SPIKE = 10;

export function stepFor(rps: number): number {
  const index = TRAFFIC_STEPS.findIndex((step) => step >= rps);
  return index === -1 ? TRAFFIC_STEPS.length - 1 : index;
}

export function rpsAt(step: number): number {
  return TRAFFIC_STEPS[step] ?? TRAFFIC_STEPS[0];
}

/** Kinds of product, for the blank canvas. */
export const TRAFFIC_MIXES: readonly { id: string; label: string; mix: Traffic['mix'] }[] = [
  { id: 'website', label: 'Website: files and reads', mix: { static: 0.3, read: 0.6, write: 0.1 } },
  {
    id: 'lookups',
    label: 'Lookups: almost all reads',
    mix: { static: 0, read: 0.99, write: 0.01 },
  },
  { id: 'orders', label: 'Orders: mostly writes', mix: { static: 0, read: 0.2, write: 0.8 } },
  { id: 'media', label: 'Media: mostly files', mix: { static: 0.8, read: 0.18, write: 0.02 } },
];

export function describeMix({ static: files, read, write }: Traffic['mix']): string {
  const parts: [number, string][] = [
    [files, 'files'],
    [read, 'reads'],
    [write, 'writes'],
  ];
  return parts
    .filter(([share]) => share > 0)
    .map(([share, name]) => `${Math.round(share * 100)}% ${name}`)
    .join(', ');
}
