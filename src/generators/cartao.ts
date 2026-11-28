import { randomInt } from 'node:crypto';
import { binsData, nomesData, type Bandeira } from '../data';
import { pick } from '../utils/random';
import { stripAccents } from '../utils/text';

export type { Bandeira };

export const BANDEIRAS: readonly Bandeira[] = ['visa', 'mastercard', 'amex', 'elo', 'hipercard'];

export interface CartaoResult {
  numero: string;
  numeroFormatado: string;
  bandeira: Bandeira;
  cvv: string;
  validade: string;
  titular: string;
}

export function luhnCheckDigit(partial: readonly number[]): number {
  let sum = 0;
  for (let i = 0; i < partial.length; i += 1) {
    let value = partial[partial.length - 1 - i];
    if (i % 2 === 0) {
      value *= 2;
      if (value > 9) value -= 9;
    }
    sum += value;
  }
  return (10 - (sum % 10)) % 10;
}

function formatarNumero(numero: string, bandeira: Bandeira): string {
  if (bandeira === 'amex') {
    return `${numero.slice(0, 4)} ${numero.slice(4, 10)} ${numero.slice(10)}`;
  }
  return numero.replace(/(.{4})/g, '$1 ').trim();
}

export function gerarCartao(bandeiraInput?: Bandeira): CartaoResult {
  const bandeira = bandeiraInput ?? pick(BANDEIRAS);
  const config = binsData[bandeira];
  if (!config) throw new Error(`Bandeira sem configuração de BIN: ${bandeira}`);

  const bin = pick(config.bins);
  let partialStr = bin;
  while (partialStr.length < config.length - 1) {
    partialStr += String(randomInt(10));
  }

  const partial = partialStr.split('').map(Number);
  const check = luhnCheckDigit(partial);
  const numero = `${partialStr}${check}`;

  const cvv = String(randomInt(0, 10 ** config.cvvLength)).padStart(config.cvvLength, '0');

  const month = randomInt(1, 13);
  const year = new Date().getFullYear() + randomInt(1, 6);
  const validade = `${String(month).padStart(2, '0')}/${year}`;

  const nomeCompleto = `${pick(nomesData.primeiros)} ${pick(nomesData.sobrenomes)}`;
  const titular = stripAccents(nomeCompleto).toUpperCase();

  return {
    numero,
    numeroFormatado: formatarNumero(numero, bandeira),
    bandeira,
    cvv,
    validade,
    titular,
  };
}
