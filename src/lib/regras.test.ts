// Regras num curso inventado, pequeno o bastante para conferir de cabeça e que não muda com a grade do semestre.
import { expect, test } from 'vitest';
import { chapeco } from '../campi/chapeco/campus.ts';
import { Curso } from '../campi/curso.ts';
import type { Course, Day, NoteKind, ScheduleEntry, Turno, TurnoSlotIndex } from '../campi/types.ts';
import { Planejador, emptyState, type Filter, type State } from './planejador.ts';

const aula = (day: Day, turno: Turno, s0: TurnoSlotIndex, s1: TurnoSlotIndex, note?: NoteKind): ScheduleEntry => {
  const own = chapeco.slots.filter((s) => s.turno === turno);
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
    note: note ? { kind: note, label: note, date: '2030-04-01' } : null,
    sourcePage: 1,
  };
};
const disciplina = (code: string, name: string, schedule: ScheduleEntry[], more: Partial<Course> = {}): Course => ({
  code,
  name,
  semester: 1,
  prerequisites: [],
  corequisites: [],
  minSemester: null,
  schedule,
  hasSchedule: schedule.length > 0,
  ...more,
});

const curso = new Curso({
  campus: chapeco,
  id: 'teste',
  name: 'Curso de teste',
  brand: ['', '', ''],
  headline: () => '',
  turnos: ['Matutino', 'Vespertino'],
  sigaaId: 0,
  logo: '',
  image: '',
  host: '',
  dados: {
    semesterLabel: '2030/1',
    sources: [],
    generatedAt: '',
    courses: [
      disciplina('BAS', 'Básica', [aula('Seg', 'Matutino', 0, 2)]),
      disciplina('OUT', 'Outra', [aula('Seg', 'Matutino', 1, 3)]),
      disciplina('INT', 'Integrada', [aula('Ter', 'Matutino', 0, 1), aula('Qua', 'Vespertino', 0, 1)], {
        semester: 2,
        prerequisites: ['BAS', 'OUT'],
      }),
      disciplina('SEG', 'Seguinte', [aula('Qui', 'Vespertino', 0, 1)], { semester: 2, prerequisites: ['BAS'] }),
      disciplina('LAB', 'Laboratório', [aula('Sex', 'Matutino', 0, 3)], { corequisites: ['BAS'] }),
      disciplina('CUR', 'Curta', [aula('Sex', 'Matutino', 1, 1)]),
      disciplina('ATE', 'Primeira metade', [aula('Sex', 'Vespertino', 0, 1, 'ate')]),
      disciplina('AT2', 'Primeira metade também', [aula('Sex', 'Vespertino', 0, 1, 'ate')]),
      disciplina('DEP', 'Segunda metade', [aula('Sex', 'Vespertino', 0, 1, 'apartir')]),
      disciplina('SEM', 'Semestre todo', [aula('Sex', 'Vespertino', 0, 1)]),
    ],
  },
});
const P = new Planejador(curso);
const com = (planned: string[], approved: string[] = []): State => ({
  ...emptyState(),
  planned: new Set(planned),
  approved: new Set(approved),
});
const textos = (s: State) => P.warningsOf(s).map((w) => w.text);

test('escolher e tirar; uma já aprovada não pode ser escolhida', () => {
  const um = P.togglePlanned(emptyState(), 'BAS');
  expect([...um.planned]).toStrictEqual(['BAS']);
  expect([...P.togglePlanned(um, 'BAS').planned]).toStrictEqual([]);
  expect([...P.togglePlanned(com([], ['BAS']), 'BAS').planned]).toStrictEqual([]);
});

test('importar o boletim tira das escolhidas só as aprovadas', () => {
  expect([...P.replaceApproved(com(['BAS', 'OUT']), ['BAS'], new Map()).planned]).toStrictEqual(['OUT']);
});

test('limpar pede confirmação mesmo quando só há escolhidas ou só aprovadas', () => {
  expect(P.requestClear(com(['BAS'])).pending).toStrictEqual({ kind: 'clear' });
  expect(P.requestClear(com([], ['BAS'])).pending).toStrictEqual({ kind: 'clear' });
});

test('estado salvo pela metade é descartado', () => {
  expect(P.parseSaved('{"approved":["BAS"]}')).toBe(null);
  expect(P.parseSaved('{"planned":["BAS"]}')).toBe(null);
  expect(P.parseSaved('{"approved":"BAS","planned":[]}')).toBe(null);
});

test('o choque mostra só o trecho em comum, em qualquer ordem', () => {
  const [bas, out] = ['BAS', 'OUT'].map((c) => curso.byCode.get(c)!.schedule[0]);
  const trecho = { day: 'Seg', start: out.start, end: bas.end };
  expect(P.analyze(['BAS', 'OUT']).clashes).toStrictEqual([{ a: 'BAS', b: 'OUT', ...trecho }]);
  expect(P.analyze(['OUT', 'BAS']).clashes).toStrictEqual([{ a: 'OUT', b: 'BAS', ...trecho }]);
});

test('"até" e "a partir de" não se chocam entre si, mas se chocam com o resto', () => {
  const choca = (a: string, b: string) => P.analyze([a, b]).clashes.length === 1;
  expect(choca('ATE', 'DEP')).toBe(false);
  expect(choca('ATE', 'AT2')).toBe(true);
  expect(choca('ATE', 'SEM')).toBe(true);
  expect(choca('SEM', 'DEP')).toBe(true);
});

test('os choques de uma disciplina não trazem os das outras', () => {
  const s = com(['BAS', 'OUT', 'LAB']);
  const pares = (code: string) => P.clashesOf(s, code).map((c) => [c.a, c.b]);
  expect(pares('CUR')).toStrictEqual([['LAB', 'CUR']]);
  expect(pares('LAB')).toStrictEqual([]);
  expect(pares('BAS')).toStrictEqual([['BAS', 'OUT']]);
  expect(pares('OUT')).toStrictEqual([['BAS', 'OUT']]);
});

test('lado a lado, a que começa antes fica na primeira faixa', () => {
  const lanes = P.lanesOf(P.analyze(['CUR', 'LAB']).blocks);
  expect(lanes.get('LAB:0')).toStrictEqual({ lane: 0, of: 2 });
  expect(lanes.get('CUR:0')).toStrictEqual({ lane: 1, of: 2 });
});

test('"falta" para uma, "faltam" para mais de uma', () => {
  expect(textos(com(['SEG']))).toStrictEqual(['Para cursar Seguinte, falta Básica.']);
  expect(textos(com(['INT']))).toStrictEqual(['Para cursar Integrada, faltam Básica, Outra.']);
  expect(textos(com([], ['SEG']))).toStrictEqual(['Seguinte está aprovada, mas falta Básica. Esqueceu de marcar?']);
  expect(textos(com([], ['INT']))).toStrictEqual([
    'Integrada está aprovada, mas faltam Básica, Outra. Esqueceu de marcar?',
  ]);
});

test('o aviso de cursar junto some quando a outra está aprovada ou escolhida', () => {
  expect(textos(com(['LAB']))).toStrictEqual(['Laboratório deve ser cursada junto com Básica ou depois dela.']);
  expect(textos(com(['LAB', 'BAS']))).toStrictEqual([]);
  expect(textos(com(['LAB'], ['BAS']))).toStrictEqual([]);
});

test('filtros: disponíveis, escolhidas e turno', () => {
  const s = com(['SEG', 'INT'], ['BAS']);
  const ficam = (f: Partial<Filter>) =>
    ['BAS', 'OUT', 'INT', 'SEG'].filter((c) =>
      P.matches(s, curso.byCode.get(c)!, { show: 'all', text: '', turno: '', ...f }),
    );
  expect(ficam({})).toStrictEqual(['BAS', 'OUT', 'INT', 'SEG']);
  expect(ficam({ show: 'available' })).toStrictEqual(['OUT', 'SEG']);
  expect(ficam({ show: 'planned' })).toStrictEqual(['INT', 'SEG']);
  expect(ficam({ turno: 'Matutino' })).toStrictEqual(['BAS', 'OUT', 'INT']); // INT tem aula nos dois turnos
  expect(ficam({ turno: 'Vespertino' })).toStrictEqual(['INT', 'SEG']);
});

test('a semana só ganha espaço na primeira aula do segundo turno', () => {
  expect(curso.slots.map((s) => s.index).filter(curso.opensTurno)).toStrictEqual([4]);
});

test('com sequências iguais, vem antes a que libera mais disciplinas', () => {
  expect(curso.chainLengthOf('BAS')).toBe(curso.chainLengthOf('OUT'));
  expect(['OUT', 'BAS'].sort(curso.byChain)).toStrictEqual(['BAS', 'OUT']);
});
