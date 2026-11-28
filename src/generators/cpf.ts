import { randomInt } from 'node:crypto';
import { pick } from '../utils/random';

const REGIOES: readonly (readonly string[])[] = [
  ['RS'],
  ['DF', 'GO', 'MT', 'MS', 'TO'],
  ['PA', 'AM', 'AC', 'AP', 'RO', 'RR'],
  ['CE', 'MA', 'PI'],
  ['PE', 'RN', 'PB', 'AL'],
  ['BA', 'SE'],
  ['MG'],
  ['RJ', 'ES'],
  ['SP'],
  ['PR', 'SC'],
];

export interface CpfResult {
  cpf: string;
  cpfFormatado: string;
  estadoOrigem: string;
  regiaoFiscal: number;
}

export function calcCpfDv(digits: readonly number[]): number {
  let sum = 0;
  const n = digits.length;
  for (let i = 0; i < n; i += 1) sum += digits[i] * (n + 1 - i);
  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

export function formatarCpf(cpf: string): string {
  return `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`;
}

export function gerarCpf(regiaoFiscal?: number): CpfResult {
  const regiao = regiaoFiscal ?? randomInt(10);
  const digits: number[] = [];
  for (let i = 0; i < 8; i += 1) digits.push(randomInt(10));
  digits.push(regiao);

  if (digits.every((d) => d === digits[0])) {
    digits[0] = (digits[0] + 1) % 10;
  }

  digits.push(calcCpfDv(digits));
  digits.push(calcCpfDv(digits));

  const cpf = digits.join('');
  return {
    cpf,
    cpfFormatado: formatarCpf(cpf),
    estadoOrigem: pick(REGIOES[regiao]),
    regiaoFiscal: regiao,
  };
}
