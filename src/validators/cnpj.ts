import {
  calcCnpjDv,
  CNPJ_WEIGHTS_1,
  CNPJ_WEIGHTS_2,
  type CnpjFormat,
} from '../generators/cnpj';

export type CnpjReason =
  | 'INVALID_LENGTH'
  | 'INVALID_CHARACTERS'
  | 'ALL_SAME_DIGITS'
  | 'INVALID_CHECK_DIGIT';

export interface CnpjValidationResult {
  valid: boolean;
  cnpj: string;
  cnpjOriginal: string;
  formato: CnpjFormat | null;
  reason: CnpjReason | null;
}

export function normalizeCnpj(input: string): string {
  return input.replace(/[./\-\s]/g, '').toUpperCase();
}

function detectFormat(value: string): CnpjFormat | null {
  if (/^[0-9]+$/.test(value)) return 'legacy';
  if (/^[0-9A-Z]+$/.test(value)) return 'alpha';
  return null;
}

export function validarCnpj(input: string): CnpjValidationResult {
  const cnpjOriginal = input;
  const cnpj = normalizeCnpj(input);

  if (cnpj.length !== 14) {
    return { valid: false, cnpj, cnpjOriginal, formato: detectFormat(cnpj), reason: 'INVALID_LENGTH' };
  }

  if (!/^[0-9A-Z]{14}$/.test(cnpj)) {
    return { valid: false, cnpj, cnpjOriginal, formato: null, reason: 'INVALID_CHARACTERS' };
  }

  if (cnpj.split('').every((c) => c === cnpj[0])) {
    return { valid: false, cnpj, cnpjOriginal, formato: detectFormat(cnpj), reason: 'ALL_SAME_DIGITS' };
  }

  const formato: CnpjFormat = /^[0-9]{14}$/.test(cnpj) ? 'legacy' : 'alpha';
  const chars = cnpj.split('');
  const base = chars.slice(0, 12);
  const dv1 = calcCnpjDv(base, CNPJ_WEIGHTS_1);
  const dv2 = calcCnpjDv([...base, String(dv1)], CNPJ_WEIGHTS_2);
  const valid = chars[12] === String(dv1) && chars[13] === String(dv2);

  return {
    valid,
    cnpj,
    cnpjOriginal,
    formato,
    reason: valid ? null : 'INVALID_CHECK_DIGIT',
  };
}
