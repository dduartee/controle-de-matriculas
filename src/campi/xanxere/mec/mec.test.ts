// Rodar: npm test. Só o que Mecânica tem de diferente: um turno só e optativas.
import { expect, test } from 'vitest';
import curso from './index.ts';
import { BoletimSigaa } from '../../../lib/boletim.ts';
import { Planejador, emptyState } from '../../../lib/planejador.ts';

const P = new Planejador(curso);

test('um turno só, o noturno', () => {
  expect(curso.turnos).toStrictEqual(['Noturno']);
  expect(curso.courses.every((c) => c.schedule.every((e) => e.turno === 'Noturno'))).toBe(true);
  const [usi] = P.analyze(['USI']).blocks;
  expect([usi.g0, usi.g1]).toStrictEqual([0, 3]);
});

test('dentro de um semestre ninguém choca', () => {
  for (const sem of curso.sems)
    expect(P.analyze(curso.semCourses(sem).map((c) => c.code)).clashes, `${sem}º`).toStrictEqual([]);
  expect(P.analyze(['CA2', 'CAN']).clashes.length).toBe(1);
});

test('optativas: marcar o semestre não mexe nelas, nem o palpite dos anteriores', () => {
  const ninth = P.toggleSemester(P.toggleApproved(emptyState(), 'LIB'), 9);
  expect(ninth.approved.has('GPQ')).toBe(true);
  expect(ninth.approved.has('LIB')).toBe(true);
  expect(ninth.approved.has('ING')).toBe(false);
  expect([...P.toggleSemester(ninth, 9).approved].filter((c) => curso.byCode.get(c)!.semester === 9)).toStrictEqual([
    'LIB',
  ]);
  expect(P.approvedFromLast(new Set(['EST'])).earlier.some(curso.isOptional)).toBe(false);
  expect(curso.required.length).toBe(59);
  const order = curso
    .semCourses(9)
    .map((c) => c.code)
    .sort(curso.byUpcoming)
    .map(curso.isOptional);
  expect(order.indexOf(true)).toBe(order.lastIndexOf(false) + 1);
});

test('boletim com os nomes sem acento do SIGAA (dados fictícios)', () => {
  const b = new BoletimSigaa(curso).parse(
    '2030.1 ALG000001 ALGEBRA LINEAR 8,0 1 APROVADO SST000002 SAUDE E SEGURANÇA DO TRABALHO 9,0 1 APROVADO LIB000003 LIBRAS 9,0 0 APROVADO CAL000004 CÁLCULO II 1,0 9 REPROVADO',
  );
  expect([b.approved, b.unknown]).toStrictEqual([['AGL', 'SST', 'LIB'], []]);
});
