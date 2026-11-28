import { describe, expect, it } from 'bun:test';
import { gerarCartao, BANDEIRAS } from '../src/generators/cartao';
import { gerarCnpj } from '../src/generators/cnpj';
import { gerarCpf } from '../src/generators/cpf';
import { gerarPessoa } from '../src/generators/pessoa';
import { validarCnpj } from '../src/validators/cnpj';
import { validarCpf } from '../src/validators/cpf';

function luhnValid(numero: string): boolean {
  let sum = 0;
  const reversed = numero.split('').reverse();
  reversed.forEach((char, index) => {
    let digit = Number(char);
    if (index % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  });
  return sum % 10 === 0;
}

describe('gerador de CPF', () => {
  it('gera CPFs válidos, formatados e sem todos os dígitos iguais', () => {
    for (let i = 0; i < 300; i += 1) {
      const result = gerarCpf();
      expect(result.cpf).toMatch(/^\d{11}$/);
      expect(result.cpfFormatado).toMatch(/^\d{3}\.\d{3}\.\d{3}-\d{2}$/);
      expect(result.regiaoFiscal).toBeGreaterThanOrEqual(0);
      expect(result.regiaoFiscal).toBeLessThanOrEqual(9);
      expect(Number(result.cpf[8])).toBe(result.regiaoFiscal);
      expect(new Set(result.cpf).size).toBeGreaterThan(1);
      expect(validarCpf(result.cpf).valid).toBe(true);
    }
  });
});

describe('gerador de CNPJ', () => {
  it('gera CNPJ alfanumérico válido por padrão', () => {
    for (let i = 0; i < 300; i += 1) {
      const result = gerarCnpj();
      expect(result.formato).toBe('alpha');
      expect(result.cnpj).toMatch(/^[0-9A-Z]{14}$/);
      expect(validarCnpj(result.cnpj).valid).toBe(true);
    }
  });

  it('gera CNPJ legado puramente numérico', () => {
    for (let i = 0; i < 300; i += 1) {
      const result = gerarCnpj({ format: 'legacy' });
      expect(result.formato).toBe('legacy');
      expect(result.cnpj).toMatch(/^\d{14}$/);
      expect(validarCnpj(result.cnpj).valid).toBe(true);
    }
  });

  it('respeita a flag filial', () => {
    for (let i = 0; i < 100; i += 1) {
      const result = gerarCnpj({ filial: true });
      expect(result.tipo).toBe('filial');
      expect(result.ordem).not.toBe('0001');
      expect(Number(result.ordem)).toBeGreaterThanOrEqual(2);
      expect(validarCnpj(result.cnpj).valid).toBe(true);
    }
  });
});

describe('gerador de cartão', () => {
  it('gera números com Luhn válido para todas as bandeiras', () => {
    for (const bandeira of BANDEIRAS) {
      for (let i = 0; i < 50; i += 1) {
        const result = gerarCartao(bandeira);
        expect(result.bandeira).toBe(bandeira);
        const expectedLength = bandeira === 'amex' ? 15 : 16;
        expect(result.numero).toHaveLength(expectedLength);
        expect(luhnValid(result.numero)).toBe(true);
        expect(result.cvv).toMatch(bandeira === 'amex' ? /^\d{4}$/ : /^\d{3}$/);
        expect(result.validade).toMatch(/^\d{2}\/\d{4}$/);
        expect(result.titular).toBe(result.titular.toUpperCase());
      }
    }
  });
});

describe('gerador de pessoa', () => {
  it('gera pessoa completa, coerente e sem PII real', () => {
    for (let i = 0; i < 100; i += 1) {
      const p = gerarPessoa();
      expect(validarCpf(p.cpf).valid).toBe(true);
      expect(p.contatos.email.endsWith('@exemplo.test')).toBe(true);
      expect(p.contatos.telefone).toMatch(/^\+55\d{11}$/);
      expect(p.endereco.cep).toMatch(/^\d{8}$/);
      expect(p.endereco.cepFormatado).toMatch(/^\d{5}-\d{3}$/);
      expect(p.endereco.uf).toMatch(/^[A-Z]{2}$/);
      expect(p.dataNascimento).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(p.rg).toMatch(/^\d{2}\.\d{3}\.\d{3}-\d$/);
    }
  });
});
