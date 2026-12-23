// Rodar: npm test
import assert from 'node:assert/strict';
import curso from '../campi/chapeco/eca/index.ts';
import type { Day, Turno, TurnoSlotIndex } from '../campi/types.ts';
import * as R from './planejador.ts';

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
assert.equal(
  curso.semCourses(1).some((c) => P.resolvePending(sem, 'only').approved.has(c.code)),
  false,
);
assert(curso.semCourses(3).every((c) => P.toggleSemester(base, 3).approved.has(c.code)));

// limpar só depois de confirmar
assert.equal(P.requestClear(base).approved.size, 18);
assert.equal(P.resolvePending(P.requestClear(base), 'only').approved.size, 0);
assert.equal(P.requestClear(none).pending, null);

// choques, faixas e avisos
const an = P.analyze(base.planned);
assert.deepEqual(an.clashes, [{ a: 'CAN', b: 'DEE', day: 'Qua', start: '15:40', end: '17:30' }]);
const lanes = P.lanesOf(an.blocks);
assert.deepEqual(
  [lanes.get('CAN:0'), lanes.get('CAN:1')!.of].map((x) => JSON.stringify(x)),
  ['{"lane":0,"of":2}', '1'],
);
assert.equal(P.clashesOf(base, 'AE1').length > 0, true);
assert.equal(P.lessonsPerWeek(base.planned), 18);
assert.deepEqual(
  P.warningsOf(base).map((w) => w.kind),
  ['clash', 'prereq', 'prereq', 'info', 'info'],
);

// vai pedir quebra: o aviso deixa de ser grave, a disciplina segue bloqueada e tirar a escolhida desfaz
const waived = P.toggleWaiver(base, 'MET');
assert.equal(P.warningsOf(base).find((w) => w.kind === 'prereq')?.waive, 'MET');
assert.deepEqual(
  P.warningsOf(waived).map((w) => w.kind),
  ['clash', 'prereq', 'waiver', 'info', 'info'],
);
assert(P.isWaived(waived, 'MET') && P.statusOf(waived, 'MET') === 'blocked');
assert(!P.isWaived(P.toggleWaiver(waived, 'MET'), 'MET') && !P.isWaived(P.toggleApproved(waived, 'ESP'), 'MET'));
assert(!P.isWaived(P.togglePlanned(P.togglePlanned(waived, 'MET'), 'MET'), 'MET'));
assert.deepEqual(P.parseSaved(R.serialize(waived)), waived);
assert.equal(P.parseSaved('{"approved":[],"planned":["MET"]}')!.waivers.size, 0);

// objetivo e caminho
assert.deepEqual(P.goalOf(base, 'TC1'), { missing: ['AGL', 'CAN', 'CI2', 'SSL'], available: ['AGL', 'CAN', 'CI2'] });
// a extensão exige o semestre anterior inteiro, então o TCC depende de quase tudo (SIGAA)
assert.equal(P.goalOf(base, 'TCC').missing.length, 31);
assert.deepEqual(P.missingOf(base, 'ADE'), ['AE2', 'MIC', 'ISM', 'TC1', 'ACE', 'DEE']);
assert.deepEqual([P.pathOf(base).size, P.pathOf(base).get('ESP'), P.pathOf(base).get('CAN')], [31, 'missing', 'new']);

// ordem no semestre: quem abre a sequência mais longa vem antes
for (const sem of curso.sems) {
  const ext = curso
    .semCourses(sem)
    .map((c) => c.code)
    .sort(curso.byUpcoming)
    .map((c) => curso.nameOf(c).startsWith('Atividades de Extensão'));
  assert(ext.lastIndexOf(true) < 1, `extensão em primeiro no semestre ${sem}`);
}
assert(curso.byChain('CAN', 'FI3') < 0 && curso.chainLengthOf('FI3') === 0);
for (const c of curso.courses)
  for (const d of curso.dependentsOf(c.code)) assert(curso.chainLengthOf(c.code) > curso.chainLengthOf(d));

// mais avançadas: pré-requisitos certos, resto dos semestres anteriores como palpite
const from = P.approvedFromLast(new Set(['CA3', 'CA1']));
assert(from.prereqs.includes('CA2') && !from.prereqs.includes('CA1'));
const ca3 = curso.byCode.get('CA3')!.semester;
assert(
  from.earlier.length > 0 &&
    from.earlier.every((c) => curso.byCode.get(c)!.semester < ca3 && !from.prereqs.includes(c)),
);
assert.deepEqual(P.approvedFromLast(new Set()), { prereqs: [], earlier: [] });
const codeOf = (name: string) => curso.courses.find((c) => c.name === name)!.code;
assert.deepEqual(
  P.approvedFromLast(new Set([codeOf('Programação III')])).prereqs.sort(),
  [codeOf('Programação I'), codeOf('Programação II')].sort(),
);

// busca sem acento, turno e estado salvo
const f = { show: 'all', text: 'calculo num', turno: '' } as const;
assert.deepEqual(
  curso.courses.filter((c) => P.matches(base, c, f)).map((c) => c.code),
  ['CAN'],
);
assert.equal(P.matches(base, curso.byCode.get('CAN')!, { ...f, turno: 'Matutino' }), false);
assert.deepEqual(R.serialize(P.parseSaved(R.serialize(base))!), R.serialize(base));
assert.equal(P.parseSaved('{"approved":["XX","CA1"],"planned":["CA1"]}')!.planned.size, 0);
assert.equal(P.parseSaved('lixo'), null);

// boletim: período letivo e em curso contada como aprovada
const bol = P.replaceApproved(
  base,
  ['CA1', 'ESP'],
  new Map([
    ['CA1', { term: '2025.2', ongoing: false }],
    ['ESP', { term: '2026.2', ongoing: true }],
  ]),
);
assert.deepEqual(
  ['CA1', 'ESP'].map((c) => P.isExpected(bol, c)),
  [false, true],
);
assert(!P.isExpected(P.toggleApproved(bol, 'ESP'), 'ESP') && P.toggleApproved(bol, 'MET').boletim.size === 2);
assert.deepEqual(P.parseSaved(R.serialize(bol)), bol);
assert.equal(P.parseSaved('{"approved":["CA1"],"planned":[]}')!.boletim.size, 0);
assert.equal(
  P.parseSaved('{"approved":[],"planned":[],"boletim":{"XX":{"term":"1","ongoing":true},"CA1":null}}')!.boletim.size,
  0,
);
assert.equal(curso.namesOf(['CA1', 'CA2', 'CA3'], 1), 'Cálculo I e mais 2');

// link das escolhidas: vai e volta na mesma ordem, sem aprovadas nem códigos estranhos
const linked = R.toLink(new Set(['MET', 'CAN']));
assert.equal(linked, '?e=MET.CAN');
assert.deepEqual(P.fromLink(linked), ['MET', 'CAN']);
assert.deepEqual(P.fromLink('#e=MET.XX.<b>.MET'), ['MET']);
assert.deepEqual(P.fromLink('?utm=x&e=MET.CAN'), ['MET', 'CAN']);
assert.deepEqual([P.fromLink(''), P.fromLink('#e='), P.fromLink('#outra')], [[], [], []]);
assert.deepEqual([...P.replacePlanned(bol, ['CA1', 'MET']).planned], ['MET']);
assert.equal(P.replacePlanned(bol, ['MET']).approved, bol.approved);

// prévia do link: troca todas as etiquetas; sem disciplinas conhecidas, não mexe na página
const { withPreview } = await import('./preview.ts');
const page = (await import('node:fs')).readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const shared = withPreview(page, P, ['MET', 'CAN'], 'https://x.app');
for (const tag of [
  'og:title" content="Meus horários 2027/1: 2 disciplinas"',
  'og:url" content="https://x.app/chapeco/eca?e=MET.CAN"',
  'og:image" content="https://x.app/api/imagem?e=MET.CAN&amp;curso=chapeco/eca"',
  'og:image:alt" content="Metrologia, Cálculo Numérico"',
  'Abra para ver ou alterar uma cópia."',
])
  assert.ok(shared.includes(tag), tag);
assert.equal(withPreview(page, P, [], 'https://x.app'), page);
