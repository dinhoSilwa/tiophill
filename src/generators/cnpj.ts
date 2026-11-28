import { randomInt } from 'node:crypto';

export type CnpjFormat = 'alpha' | 'legacy';

const ALNUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const CNPJ_WEIGHTS_1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] as const;
export const CNPJ_WEIGHTS_2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] as const;

export interface CnpjResult {
  cnpj: string;
  cnpjFormatado: string;
  formato: CnpjFormat;
  tipo: 'matriz' | 'filial';
  raiz: string;
  ordem: string;
  digitoVerificador: string;
}

export function cnpjCharValue(char: string): number {
  return char.charCodeAt(0) - 48;
}

export function calcCnpjDv(chars: readonly string[], weights: readonly number[]): number {
  let sum = 0;
  for (let i = 0; i < weights.length; i += 1) {
    sum += cnpjCharValue(chars[i]) * weights[i];
  }
  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

export function formatarCnpj(cnpj: string): string {
  return `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5, 8)}/${cnpj.slice(8, 12)}-${cnpj.slice(12)}`;
}

export interface GerarCnpjOptions {
  format?: CnpjFormat;
  filial?: boolean;
}

export function gerarCnpj(opts: GerarCnpjOptions = {}): CnpjResult {
  const formato = opts.format ?? 'alpha';
  const filial = opts.filial ?? false;

  let raiz = '';
  for (let i = 0; i < 8; i += 1) {
    raiz += formato === 'legacy' ? String(randomInt(10)) : ALNUM[randomInt(ALNUM.length)];
  }
  const ordem = filial ? String(2 + randomInt(9998)).padStart(4, '0') : '0001';

  const base = `${raiz}${ordem}`.split('');
  if (base.every((c) => c === base[0])) {
    base[0] = base[0] === '0' ? '1' : '0';
  }

  const dv1 = calcCnpjDv(base, CNPJ_WEIGHTS_1);
  const dv2 = calcCnpjDv([...base, String(dv1)], CNPJ_WEIGHTS_2);
  const raizFinal = base.slice(0, 8).join('');
  const cnpj = `${base.join('')}${dv1}${dv2}`;

  return {
    cnpj,
    cnpjFormatado: formatarCnpj(cnpj),
    formato,
    tipo: ordem === '0001' ? 'matriz' : 'filial',
    raiz: raizFinal,
    ordem,
    digitoVerificador: `${dv1}${dv2}`,
  };
}
