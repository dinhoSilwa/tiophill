import fs from 'node:fs';
import path from 'node:path';

export type Bandeira = 'visa' | 'mastercard' | 'amex' | 'elo' | 'hipercard';

export interface NomesData {
  primeiros: string[];
  sobrenomes: string[];
}

export interface CidadeEntry {
  cidade: string;
  uf: string;
  cepPrefix: string;
  ddd: string;
  bairros: string[];
}

export interface CidadesData {
  logradouros: string[];
  cidades: CidadeEntry[];
}

export interface BinConfig {
  length: number;
  cvvLength: number;
  bins: string[];
}

export type BinsData = Record<string, BinConfig>;

const DATA_DIR = process.env.TIOPHILL_DATA_DIR ?? path.resolve(process.cwd(), 'data');

function loadJson<T>(file: string): T {
  const full = path.join(DATA_DIR, file);
  return JSON.parse(fs.readFileSync(full, 'utf8')) as T;
}

export const nomesData: NomesData = loadJson<NomesData>('nomes.json');
export const cidadesData: CidadesData = loadJson<CidadesData>('cidades.json');
export const binsData: BinsData = loadJson<BinsData>('bins.json');
