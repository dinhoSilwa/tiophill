import { describe, expect, it } from 'bun:test';
import {
  computeKpis,
  dailyCounts,
  dayKey,
  filterEvents,
  formatDateTimeBR,
  formatRelativeBR,
  groupByDay,
  kindLabel,
  matchesQuery,
  truncate,
} from '../extension/history.js';

const iso = (y, m, d, h = 12, min = 0, sec = 0) =>
  new Date(y, m - 1, d, h, min, sec).toISOString();

function event(overrides = {}) {
  return {
    id: 'fill_test',
    at: iso(2026, 11, 28, 10),
    origin: 'http://localhost:5500',
    url: 'http://localhost:5500/demo/cadastro.html',
    title: 'Cadastro — demo',
    scan: 12,
    matched: 12,
    filled: 11,
    storeValues: true,
    fields: [
      { kind: 'fullName', label: 'Nome completo', value: 'Mariana Costa' },
      { kind: 'cpf', label: 'CPF', value: '529.982.247-25' },
    ],
    ...overrides,
  };
}

describe('datas', () => {
  it('dayKey usa o fuso local', () => {
    expect(dayKey(iso(2026, 11, 28, 23))).toBe('2026-11-28');
    expect(dayKey('inválida')).toBe('');
  });

  it('formatDateTimeBR formata em pt-BR', () => {
    expect(formatDateTimeBR(iso(2026, 11, 28, 14, 5))).toContain('28/11/2026');
    expect(formatDateTimeBR('inválida')).toBe('');
  });

  it('formatRelativeBR escala min/h/d e cai para data absoluta', () => {
    const now = new Date(2026, 10, 28, 12, 0).getTime();
    expect(formatRelativeBR(iso(2026, 11, 28, 11, 59, 40), now)).toBe('agora há pouco');
    expect(formatRelativeBR(iso(2026, 11, 28, 11, 55), now)).toBe('há 5 min');
    expect(formatRelativeBR(iso(2026, 11, 28, 9, 0), now)).toBe('há 3 h');
    expect(formatRelativeBR(iso(2026, 11, 26, 12, 0), now)).toBe('há 2 d');
    expect(formatRelativeBR(iso(2026, 10, 1, 12, 0), now)).toContain('01/10/2026');
    expect(formatRelativeBR('inválida', now)).toBe('');
  });
});

describe('agrupamento e KPIs', () => {
  it('groupByDay agrupa por dia e ordena do mais recente para o mais antigo', () => {
    const events = [
      event({ id: 'a', at: iso(2026, 11, 28, 10) }),
      event({ id: 'b', at: iso(2026, 11, 28, 9) }),
      event({ id: 'c', at: iso(2026, 11, 27, 18) }),
    ];
    const groups = groupByDay(events);
    expect(groups.map((g) => g.key)).toEqual(['2026-11-28', '2026-11-27']);
    expect(groups[0].events.map((e) => e.id)).toEqual(['a', 'b']);
  });

  it('computeKpis soma campos, conta sites distintos e acha o último preenchimento', () => {
    const events = [
      event({ at: iso(2026, 11, 27, 9), origin: 'http://localhost:5500' }),
      event({ at: iso(2026, 11, 28, 10), origin: 'http://localhost:5500', filled: 5 }),
      event({ at: iso(2026, 11, 28, 11), origin: 'https://outro.test', filled: 3 }),
    ];
    const kpis = computeKpis(events);
    expect(kpis.totalFills).toBe(3);
    expect(kpis.totalFields).toBe(11 + 5 + 3);
    expect(kpis.distinctSites).toBe(2);
    expect(kpis.lastFillAt).toBe(iso(2026, 11, 28, 11));
  });

  it('computeKpis usa fields.length quando filled está ausente', () => {
    const kpis = computeKpis([event({ filled: undefined })]);
    expect(kpis.totalFields).toBe(2);
  });

  it('dailyCounts devolve a janela completa, com zeros, em ordem crescente', () => {
    const now = new Date(2026, 10, 28, 12);
    const events = [
      event({ at: iso(2026, 11, 28, 9) }),
      event({ at: iso(2026, 11, 28, 10) }),
      event({ at: iso(2026, 11, 20, 10) }),
    ];
    const days = dailyCounts(events, 14, now);
    expect(days).toHaveLength(14);
    expect(days[13].key).toBe('2026-11-28');
    expect(days[13].count).toBe(2);
    expect(days[5].key).toBe('2026-11-20');
    expect(days[5].count).toBe(1);
    expect(days[0].count).toBe(0);
  });
});

describe('busca e filtro', () => {
  const events = [
    event({ id: 'a', title: 'Cadastro — demo', origin: 'http://localhost:5500' }),
    event({
      id: 'b',
      title: 'Checkout',
      origin: 'https://loja.test',
      url: 'https://loja.test/pagar',
      fields: [{ kind: 'email', label: 'E-mail', value: 'ana@exemplo.test' }],
    }),
  ];

  it('filterEvents filtra por site', () => {
    expect(filterEvents(events, { site: 'https://loja.test' }).map((e) => e.id)).toEqual(['b']);
    expect(filterEvents(events, { site: '' })).toHaveLength(2);
  });

  it('filterEvents busca em título, label, valor e tipo', () => {
    expect(filterEvents(events, { query: 'checkout' }).map((e) => e.id)).toEqual(['b']);
    expect(filterEvents(events, { query: 'cpf' }).map((e) => e.id)).toEqual(['a']);
    expect(filterEvents(events, { query: 'ana@exemplo' }).map((e) => e.id)).toEqual(['b']);
  });

  it('matchesQuery exige todos os tokens', () => {
    expect(matchesQuery(events[1], 'loja ana')).toBe(true);
    expect(matchesQuery(events[1], 'loja cpf')).toBe(false);
    expect(matchesQuery(events[1], '   ')).toBe(true);
  });
});

describe('utilitários', () => {
  it('truncate corta e adiciona reticências', () => {
    expect(truncate('abc', 5)).toBe('abc');
    expect(truncate('abcdefgh', 5)).toBe('abcd…');
    expect(truncate(null, 3)).toBe('');
  });

  it('kindLabel mapeia kinds conhecidos com fallback', () => {
    expect(kindLabel('cpf')).toBe('CPF');
    expect(kindLabel('birthdate')).toBe('Data de nascimento');
    expect(kindLabel('desconhecido')).toBe('desconhecido');
    expect(kindLabel(null)).toBe('Campo');
  });
});
