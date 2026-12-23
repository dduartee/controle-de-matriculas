// Rodar: npm test
import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import curso from '../campi/chapeco/eca/index.ts';
import type { Day, Turno, TurnoSlotIndex } from '../campi/types.ts';
import * as R from './planejador.ts';
import { withPreview } from './preview.ts';

const P = new R.Planejador(curso);

// horários fixos, para os testes não dependerem da grade do semestre publicado
const FIXED: Record<string, [Day, Turno, TurnoSlotIndex, TurnoSlotIndex][]> = {
  CAN: [
    ['Qua', 'Vespertino', 2, 3],
    ['Qui', 'Vespertino', 2, 3],
  ],
  DEE: [['Qua', 'Vespertino', 2, 3]],
  MET: [['Ter', 'Vespertino', 2, 3]],
  RED: [
    ['Ter', 'Matutino', 2, 3],
    ['Qua', 'Matutino', 2, 3],
  ],
  ADE: [['Seg', 'Matutino', 0, 1]],
  FI3: [['Seg', 'Vespertino', 0, 3]],
  AE1: [['Ter', 'Matutino', 0, 3]],
  ESP: [['Sex', 'Matutino', 0, 3]],
};
for (const [code, blocks] of Object.entries(FIXED)) {
  const c = curso.byCode.get(code)!;
  c.hasSchedule = blocks.length > 0;
  c.schedule = blocks.map(([day, turno, s0, s1]) => {
    const own = curso.slots.filter((s) => s.turno === turno);
    return {
      day,
      turno,
      s0,
      s1,
      start: own[s0].start,
      end: own[s1].end,
      room: 'SALA',
      teacher: 'PROFESSOR',
      turma: 'Regular',
      note: null,
      sourcePage: 1,
    };
  });
}

// caso inventado: três primeiros semestres aprovados, menos ESP
const done = curso.courses.filter((c) => c.semester <= 3 && c.code !== 'ESP').map((c) => c.code);
const base: R.State = {
  approved: new Set(done),
  planned: new Set(['CAN', 'DEE', 'MET', 'RED', 'ADE', 'FI3']),
  waivers: new Set(),
  boletim: new Map(),
  pending: null,
};
const none = R.emptyState();
const codeOf = (name: string) => curso.courses.find((c) => c.name === name)!.code;
// com boletim: uma aprovada e outra ainda em curso
const bol = P.replaceApproved(
  base,
  ['CA1', 'ESP'],
  new Map([
    ['CA1', { term: '2025.2', ongoing: false }],
    ['ESP', { term: '2026.2', ongoing: true }],
  ]),
);

test('aprovar puxa os pré-requisitos e tira dos horários', () => {
  const met = P.toggleApproved(base, 'MET');
  expect(met.approved.has('ESP')).toBe(true);
  expect(met.planned.has('MET')).toBe(false);
});

test('desaprovar com dependentes pede confirmação e respeita o escopo', () => {
  const ask = P.toggleApproved(base, 'CA1');
  expect(ask.pending).toMatchObject({ kind: 'course', deps: expect.arrayContaining(['CA3']) });
  expect(ask.approved.has('CA1')).toBe(true);
  expect(P.resolvePending(ask, 'cancel').approved.has('CA1')).toBe(true);
  const only = P.resolvePending(ask, 'only');
  expect(only.approved.has('CA1')).toBe(false);
  expect(only.approved.has('CA3')).toBe(true);
  expect(P.missingOf(only, 'CA2')).toContain('CA1');
  expect(P.resolvePending(ask, 'deps').approved.has('CA3')).toBe(false);
});

test('o semestre inteiro segue a mesma regra, sem contar as dele como dependentes', () => {
  const sem = P.toggleSemester(base, 1);
  expect(sem.pending).toMatchObject({ kind: 'semester', deps: expect.arrayContaining(['CA2']) });
  expect(sem.pending).toMatchObject({ deps: expect.not.arrayContaining(['CA1']) });
  expect(curso.semCourses(1).some((c) => P.resolvePending(sem, 'only').approved.has(c.code))).toBe(false);
  expect(curso.semCourses(3).every((c) => P.toggleSemester(base, 3).approved.has(c.code))).toBe(true);
});

test('só limpa depois de confirmar', () => {
  expect(P.requestClear(base).approved.size).toBe(18);
  expect(P.resolvePending(P.requestClear(base), 'only').approved.size).toBe(0);
  expect(P.requestClear(none).pending).toBe(null);
});

test('choques, faixas e avisos', () => {
  const an = P.analyze(base.planned);
  expect(an.clashes).toStrictEqual([{ a: 'CAN', b: 'DEE', day: 'Qua', start: '15:40', end: '17:30' }]);
  const lanes = P.lanesOf(an.blocks);
  expect([lanes.get('CAN:0'), lanes.get('CAN:1')!.of].map((x) => JSON.stringify(x))).toStrictEqual([
    '{"lane":0,"of":2}',
    '1',
  ]);
  expect(P.clashesOf(base, 'AE1').length).toBeGreaterThan(0);
  expect(P.lessonsPerWeek(base.planned)).toBe(18);
  expect(P.warningsOf(base).map((w) => w.kind)).toStrictEqual(['clash', 'prereq', 'prereq', 'info', 'info']);
});

test('pedir quebra suaviza o aviso, mas a disciplina segue bloqueada', () => {
  const waived = P.toggleWaiver(base, 'MET');
  expect(P.warningsOf(base).find((w) => w.kind === 'prereq')?.waive).toBe('MET');
  expect(P.warningsOf(waived).map((w) => w.kind)).toStrictEqual(['clash', 'prereq', 'waiver', 'info', 'info']);
  expect(P.isWaived(waived, 'MET')).toBe(true);
  expect(P.statusOf(waived, 'MET')).toBe('blocked');
  expect(P.isWaived(P.toggleWaiver(waived, 'MET'), 'MET')).toBe(false);
  expect(P.isWaived(P.toggleApproved(waived, 'ESP'), 'MET')).toBe(false);
  expect(P.isWaived(P.togglePlanned(P.togglePlanned(waived, 'MET'), 'MET'), 'MET')).toBe(false);
  expect(P.parseSaved(R.serialize(waived))).toStrictEqual(waived);
  expect(P.parseSaved('{"approved":[],"planned":["MET"]}')!.waivers.size).toBe(0);
});

test('objetivo e caminho', () => {
  expect(P.goalOf(base, 'TC1')).toStrictEqual({
    missing: ['AGL', 'CAN', 'CI2', 'SSL'],
    available: ['AGL', 'CAN', 'CI2'],
  });
  // a extensão exige o semestre anterior inteiro, então o TCC depende de quase tudo (SIGAA)
  expect(P.goalOf(base, 'TCC').missing.length).toBe(31);
  expect(P.missingOf(base, 'ADE')).toStrictEqual(['AE2', 'MIC', 'ISM', 'TC1', 'ACE', 'DEE']);
  expect([P.pathOf(base).size, P.pathOf(base).get('ESP'), P.pathOf(base).get('CAN')]).toStrictEqual([
    31,
    'missing',
    'new',
  ]);
});

test('no semestre, quem abre a sequência mais longa vem antes', () => {
  for (const sem of curso.sems) {
    const ext = curso
      .semCourses(sem)
      .map((c) => c.code)
      .sort(curso.byUpcoming)
      .map((c) => curso.nameOf(c).startsWith('Atividades de Extensão'));
    expect(ext.lastIndexOf(true), `extensão em primeiro no semestre ${sem}`).toBeLessThan(1);
  }
  expect(curso.byChain('CAN', 'FI3')).toBeLessThan(0);
  expect(curso.chainLengthOf('FI3')).toBe(0);
  for (const c of curso.courses)
    for (const d of curso.dependentsOf(c.code))
      expect(curso.chainLengthOf(c.code)).toBeGreaterThan(curso.chainLengthOf(d));
});

test('a partir das mais avançadas: pré-requisitos certos, o resto como palpite', () => {
  const from = P.approvedFromLast(new Set(['CA3', 'CA1']));
  expect(from.prereqs).toContain('CA2');
  expect(from.prereqs).not.toContain('CA1');
  const ca3 = curso.byCode.get('CA3')!.semester;
  expect(from.earlier.length).toBeGreaterThan(0);
  expect(from.earlier.every((c) => curso.byCode.get(c)!.semester < ca3 && !from.prereqs.includes(c))).toBe(true);
  expect(P.approvedFromLast(new Set())).toStrictEqual({ prereqs: [], earlier: [] });
  expect(P.approvedFromLast(new Set([codeOf('Programação III')])).prereqs.sort()).toStrictEqual(
    [codeOf('Programação I'), codeOf('Programação II')].sort(),
  );
});

test('busca sem acento, por turno, e estado salvo', () => {
  const f = { show: 'all', text: 'calculo num', turno: '' } as const;
  expect(curso.courses.filter((c) => P.matches(base, c, f)).map((c) => c.code)).toStrictEqual(['CAN']);
  expect(P.matches(base, curso.byCode.get('CAN')!, { ...f, turno: 'Matutino' })).toBe(false);
  expect(R.serialize(P.parseSaved(R.serialize(base))!)).toStrictEqual(R.serialize(base));
  expect(P.parseSaved('{"approved":["XX","CA1"],"planned":["CA1"]}')!.planned.size).toBe(0);
  expect(P.parseSaved('lixo')).toBe(null);
});

test('o boletim guarda o período e marca as que estão em curso', () => {
  expect(['CA1', 'ESP'].map((c) => P.isExpected(bol, c))).toStrictEqual([false, true]);
  expect(P.isExpected(P.toggleApproved(bol, 'ESP'), 'ESP')).toBe(false);
  expect(P.toggleApproved(bol, 'MET').boletim.size).toBe(2);
  expect(P.parseSaved(R.serialize(bol))).toStrictEqual(bol);
  expect(P.parseSaved('{"approved":["CA1"],"planned":[]}')!.boletim.size).toBe(0);
  expect(
    P.parseSaved('{"approved":[],"planned":[],"boletim":{"XX":{"term":"1","ongoing":true},"CA1":null}}')!.boletim.size,
  ).toBe(0);
  expect(curso.namesOf(['CA1', 'CA2', 'CA3'], 1)).toBe('Cálculo I e mais 2');
});

test('o link das escolhidas vai e volta na mesma ordem, sem códigos estranhos', () => {
  const linked = R.toLink(new Set(['MET', 'CAN']));
  expect(linked).toBe('?e=MET.CAN');
  expect(P.fromLink(linked)).toStrictEqual(['MET', 'CAN']);
  expect(P.fromLink('#e=MET.XX.<b>.MET')).toStrictEqual(['MET']);
  expect(P.fromLink('?utm=x&e=MET.CAN')).toStrictEqual(['MET', 'CAN']);
  expect([P.fromLink(''), P.fromLink('#e='), P.fromLink('#outra')]).toStrictEqual([[], [], []]);
  expect([...P.replacePlanned(bol, ['CA1', 'MET']).planned]).toStrictEqual(['MET']);
  expect(P.replacePlanned(bol, ['MET']).approved).toBe(bol.approved);
});

test('a prévia do link troca todas as etiquetas; sem disciplinas, não mexe na página', () => {
  const page = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  const shared = withPreview(page, P, ['MET', 'CAN'], 'https://x.app');
  for (const tag of [
    'og:title" content="Meus horários 2027/1: 2 disciplinas"',
    'og:url" content="https://x.app/chapeco/eca?e=MET.CAN"',
    'og:image" content="https://x.app/api/imagem?e=MET.CAN&amp;curso=chapeco/eca"',
    'og:image:alt" content="Metrologia, Cálculo Numérico"',
    'Abra para ver ou alterar uma cópia."',
  ])
    expect(shared, tag).toContain(tag);
  expect(withPreview(page, P, [], 'https://x.app')).toBe(page);
});
