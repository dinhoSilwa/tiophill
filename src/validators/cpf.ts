import { calcCpfDv } from '../generators/cpf';

export type CpfReason = 'INVALID_LENGTH' | 'ALL_SAME_DIGITS' | 'INVALID_CHECK_DIGIT';

export interface CpfValidationResult {
  valid: boolean;
  cpf: string;
  cpfOriginal: string;
  reason: CpfReason | null;
}

export function validarCpf(input: string): CpfValidationResult {
  const cpfOriginal = input;
  const cpf = input.replace(/\D/g, '');

  if (cpf.length !== 11) {
    return { valid: false, cpf, cpfOriginal, reason: 'INVALID_LENGTH' };
  }

  if (cpf.split('').every((c) => c === cpf[0])) {
    return { valid: false, cpf, cpfOriginal, reason: 'ALL_SAME_DIGITS' };
  }

  const digits = cpf.split('').map(Number);
  const dv1 = calcCpfDv(digits.slice(0, 9));
  const dv2 = calcCpfDv([...digits.slice(0, 9), dv1]);
  const valid = digits[9] === dv1 && digits[10] === dv2;

  return {
    valid,
    cpf,
    cpfOriginal,
    reason: valid ? null : 'INVALID_CHECK_DIGIT',
  };
}
