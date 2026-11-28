import { randomInt } from 'node:crypto';

export function pick<T>(items: readonly T[]): T {
  if (items.length === 0) throw new Error('pick() chamado com lista vazia');
  return items[randomInt(items.length)];
}

export function digits(count: number): string {
  let out = '';
  for (let i = 0; i < count; i += 1) out += randomInt(10);
  return out;
}

export function randInt(min: number, maxExclusive: number): number {
  return randomInt(min, maxExclusive);
}
