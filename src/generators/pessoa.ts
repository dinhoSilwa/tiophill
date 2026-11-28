import { randomInt } from 'node:crypto';
import { cidadesData, nomesData } from '../data';
import { pick } from '../utils/random';
import { slugify } from '../utils/text';
import { gerarCpf } from './cpf';

export interface Endereco {
  logradouro: string;
  numero: string;
  complemento: string | null;
  bairro: string;
  cidade: string;
  uf: string;
  cep: string;
  cepFormatado: string;
}

export interface Contatos {
  email: string;
  telefone: string;
}

export interface PessoaResult {
  nome: string;
  cpf: string;
  cpfFormatado: string;
  estadoOrigemCPF: string;
  rg: string;
  dataNascimento: string;
  endereco: Endereco;
  contatos: Contatos;
}

function gerarRg(): string {
  const block = (n: number): string => String(randomInt(0, 10 ** n)).padStart(n, '0');
  return `${block(2)}.${block(3)}.${block(3)}-${randomInt(10)}`;
}

function gerarDataNascimento(): string {
  const today = new Date();
  const idade = randomInt(18, 81);
  const ano = today.getFullYear() - idade;
  const mes = randomInt(1, 13);
  const dia = randomInt(1, 29);
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

export function gerarPessoa(): PessoaResult {
  const nome = `${pick(nomesData.primeiros)} ${pick(nomesData.sobrenomes)} ${pick(nomesData.sobrenomes)}`;
  const cpfResult = gerarCpf();

  const cidade = pick(cidadesData.cidades);
  const bairro = pick(cidade.bairros);
  const logradouro = pick(cidadesData.logradouros);
  const numero = String(randomInt(1, 2000));
  const complemento = randomInt(2) === 0 ? `Apto ${randomInt(1, 300)}` : null;

  const cepDigits = `${cidade.cepPrefix}${String(randomInt(0, 1_000_000)).padStart(6, '0')}`;
  const cep = cepDigits.slice(0, 8);

  const telefone = `+55${cidade.ddd}9${String(randomInt(0, 100_000_000)).padStart(8, '0')}`;
  const email = `${slugify(nome)}@exemplo.test`;

  return {
    nome,
    cpf: cpfResult.cpf,
    cpfFormatado: cpfResult.cpfFormatado,
    estadoOrigemCPF: cpfResult.estadoOrigem,
    rg: gerarRg(),
    dataNascimento: gerarDataNascimento(),
    endereco: {
      logradouro,
      numero,
      complemento,
      bairro,
      cidade: cidade.cidade,
      uf: cidade.uf,
      cep,
      cepFormatado: `${cep.slice(0, 5)}-${cep.slice(5)}`,
    },
    contatos: {
      email,
      telefone,
    },
  };
}
