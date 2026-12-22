// Rodar: npm test
import assert from 'node:assert/strict';
import { PLANNER } from '../data/index.ts';
import { isUsable, newerData } from '../data/latest.ts';
import type { Day, Turno, TurnoSlotIndex } from '../data/planner.types.ts';
import * as P from './planner.ts';

// horários fixos, para os testes não dependerem da grade do semestre publicado
const FIXED: Record<string, [Day, Turno, TurnoSlotIndex, TurnoSlotIndex][]> = {
  CAN: [['Qua', 'Vespertino', 2, 3], ['Qui', 'Vespertino', 2, 3]],
  DEE: [['Qua', 'Vespertino', 2, 3]],
  MET: [['Ter', 'Vespertino', 2, 3]],
  RED: [['Ter', 'Matutino', 2, 3], ['Qua', 'Matutino', 2, 3]],
  ADE: [['Seg', 'Matutino', 0, 1]],
  FI3: [['Seg', 'Vespertino', 0, 3]],
  AE1: [['Ter', 'Matutino', 0, 3]],
  ESP: [['Sex', 'Matutino', 0, 3]],
};
for (const [code, blocks] of Object.entries(FIXED)) {
  const c = P.BY_CODE.get(code)!;
  c.hasSchedule = blocks.length > 0;
  c.schedule = blocks.map(([day, turno, s0, s1]) => {
    const own = P.SLOTS.filter((s) => s.turno === turno);
    return { day, turno, s0, s1, start: own[s0].start, end: own[s1].end, room: 'SALA', teacher: 'PROFESSOR', turma: 'Regular', note: null, sourcePage: 1 };
  });
}

// caso inventado: três primeiros semestres aprovados, menos ESP
const done = P.COURSES.filter((c) => c.semester <= 3 && c.code !== 'ESP').map((c) => c.code);
const base: P.State = { approved: new Set(done), planned: new Set(['CAN', 'DEE', 'MET', 'RED', 'ADE', 'FI3']), boletim: new Map(), pending: null };
const none = P.emptyState();

// aprovar puxa pré-requisitos e tira da grade
const met = P.toggleApproved(base, 'MET');
assert(met.approved.has('ESP') && !met.planned.has('MET'));

// desaprovar com dependentes pede confirmação e respeita o escopo
const ask = P.toggleApproved(base, 'CA1');
assert(ask.pending?.kind === 'course' && ask.pending.deps.includes('CA3') && ask.approved.has('CA1'));
assert(P.resolvePending(ask, 'cancel').approved.has('CA1'));
const only = P.resolvePending(ask, 'only');
assert(!only.approved.has('CA1') && only.approved.has('CA3'));
assert.deepEqual(P.missingOf(only, 'CA2').includes('CA1'), true);
assert(!P.resolvePending(ask, 'deps').approved.has('CA3'));

// semestre inteiro: mesma regra; as do próprio semestre não contam como dependentes
const sem = P.toggleSemester(base, 1);
assert(sem.pending?.kind === 'semester' && sem.pending.deps.includes('CA2') && !sem.pending.deps.includes('CA1'));
assert.equal(P.semCourses(1).some((c) => P.resolvePending(sem, 'only').approved.has(c.code)), false);
assert(P.semCourses(3).every((c) => P.toggleSemester(base, 3).approved.has(c.code)));

// limpar só depois de confirmar
assert.equal(P.requestClear(base).approved.size, 18);
assert.equal(P.resolvePending(P.requestClear(base), 'only').approved.size, 0);
assert.equal(P.requestClear(none).pending, null);

// choques, faixas e avisos
const an = P.analyze(base.planned);
assert.deepEqual(an.clashes, [{ a: 'CAN', b: 'DEE', day: 'Qua', start: '15:40', end: '17:30' }]);
const lanes = P.lanesOf(an.blocks);
assert.deepEqual([lanes.get('CAN:0'), lanes.get('CAN:1')!.of].map((x) => JSON.stringify(x)), ['{"lane":0,"of":2}', '1']);
assert.equal(P.clashesOf(base, 'AE1').length > 0, true);
assert.equal(P.lessonsPerWeek(base.planned), 18);
assert.deepEqual(P.warningsOf(base).map((w) => w.kind), ['clash', 'prereq', 'prereq', 'info', 'info']);

// pedido de quebra
assert.equal(P.warningsOf(base).find((w) => w.kind === 'prereq')?.waive, 'MET');
assert(P.waiverText(base, 'MET').includes(`do pré-requisito Estatística e Probabilidade para poder cursar Metrologia em ${P.META.semesterLabel}.`));
assert(!P.waiverText(base, 'MET').includes('mesmo período'));
assert(P.waiverText(P.togglePlanned(base, 'ESP'), 'MET').includes('Pretendo cursar Estatística e Probabilidade no mesmo período letivo.'));

// objetivo e caminho
assert.deepEqual(P.goalOf(base, 'TC1'), { missing: ['AGL', 'CAN', 'CI2', 'SSL'], available: ['AGL', 'CAN', 'CI2'] });
// a extensão exige o semestre anterior inteiro, então o TCC depende de quase tudo (SIGAA)
assert.equal(P.goalOf(base, 'TCC').missing.length, 31);
assert.deepEqual(P.missingOf(base, 'ADE'), ['AE2', 'MIC', 'ISM', 'TC1', 'ACE', 'DEE']);
assert.deepEqual([P.pathOf(base).size, P.pathOf(base).get('ESP'), P.pathOf(base).get('CAN')], [31, 'missing', 'new']);

// ordem no semestre: quem abre a sequência mais longa vem antes
assert(P.byChain('CAN', 'FI3') < 0 && P.chainLengthOf('FI3') === 0);
for (const c of P.COURSES) for (const d of P.dependentsOf(c.code)) assert(P.chainLengthOf(c.code) > P.chainLengthOf(d));

// mais avançadas: pré-requisitos certos, resto dos semestres anteriores como palpite
const from = P.approvedFromLast(new Set(['CA3', 'CA1']));
assert(from.prereqs.includes('CA2') && !from.prereqs.includes('CA1'));
const ca3 = P.BY_CODE.get('CA3')!.semester;
assert(from.earlier.length > 0 && from.earlier.every((c) => P.BY_CODE.get(c)!.semester < ca3 && !from.prereqs.includes(c)));
assert.deepEqual(P.approvedFromLast(new Set()), { prereqs: [], earlier: [] });

// busca sem acento, turno e estado salvo
const f = { show: 'all', text: 'calculo num', turno: '' } as const;
assert.deepEqual(P.COURSES.filter((c) => P.matches(base, c, f)).map((c) => c.code), ['CAN']);
assert.equal(P.matches(base, P.BY_CODE.get('CAN')!, { ...f, turno: 'Matutino' }), false);
assert.deepEqual(P.serialize(P.parseSaved(P.serialize(base))!), P.serialize(base));
assert.equal(P.parseSaved('{"approved":["XX","CA1"],"planned":["CA1"]}')!.planned.size, 0);
assert.equal(P.parseSaved('lixo'), null);

// boletim: período letivo e em curso contada como aprovada
const bol = P.replaceApproved(base, ['CA1', 'ESP'], new Map([['CA1', { term: '2025.2', ongoing: false }], ['ESP', { term: '2026.2', ongoing: true }]]));
assert.deepEqual(['CA1', 'ESP'].map((c) => P.isExpected(bol, c)), [false, true]);
assert(!P.isExpected(P.toggleApproved(bol, 'ESP'), 'ESP') && P.toggleApproved(bol, 'MET').boletim.size === 2);
assert.deepEqual(P.parseSaved(P.serialize(bol)), bol);
assert.equal(P.parseSaved('{"approved":["CA1"],"planned":[]}')!.boletim.size, 0);
assert.equal(P.parseSaved('{"approved":[],"planned":[],"boletim":{"XX":{"term":"1","ongoing":true},"CA1":null}}')!.boletim.size, 0);
assert.equal(P.namesOf(['CA1', 'CA2', 'CA3'], 1), 'Cálculo I e mais 2');

// código de horário do SIGAA
assert.deepEqual(['FI3', 'CAN', 'ESP'].map((c) => P.sigaaCode(P.BY_CODE.get(c)!)), ['2T1234', '45T34', '6M1234']);
assert(P.COURSES.every((c) => (P.sigaaCode(c) !== '') === c.hasSchedule));

// sábados letivos: toda data cai mesmo num sábado
for (const [sem, dates] of Object.entries(P.SATURDAYS))
  for (const d of dates) {
    const [day, month] = d.split('/').map(Number);
    assert.equal(new Date(Number(sem.slice(0, 4)), month - 1, day).getDay(), 6, `${d} não é sábado`);
  }
assert(P.SATURDAYS['2027/1'].length > 0);

// dados publicados: só troca se vierem inteiros
assert(isUsable(structuredClone(PLANNER), PLANNER));
assert(!isUsable(null, PLANNER) && !isUsable({ ...PLANNER, courses: PLANNER.courses.slice(1) }, PLANNER) && !isUsable({ ...PLANNER, slots: [] }, PLANNER));
assert.equal(newerData(PLANNER), PLANNER);

console.log('planner.test.ts: ok');
