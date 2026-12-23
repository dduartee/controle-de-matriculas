// Rodar: npm test. Só o que Mecânica tem de diferente: um turno só e optativas.
import assert from 'node:assert/strict';
import curso from './index.ts';
import { BoletimSigaa } from '../../../lib/boletim.ts';
import { Planejador, emptyState } from '../../../lib/planejador.ts';

const P = new Planejador(curso);

assert.deepEqual(curso.turnos, ['Noturno']);
assert(curso.courses.every((c) => c.schedule.every((e) => e.turno === 'Noturno')));
const [usi] = P.analyze(['USI']).blocks;
assert.deepEqual([usi.g0, usi.g1], [0, 3]);

// dentro de um semestre da grade ninguém choca
for (const sem of curso.sems)
  assert.deepEqual(P.analyze(curso.semCourses(sem).map((c) => c.code)).clashes, [], `${sem}º`);
assert.equal(P.analyze(['CA2', 'CAN']).clashes.length, 1);

// optativas: marcar ou desmarcar o semestre não mexe nelas, nem o palpite dos semestres anteriores
const ninth = P.toggleSemester(P.toggleApproved(emptyState(), 'LIB'), 9);
assert(ninth.approved.has('GPQ') && ninth.approved.has('LIB') && !ninth.approved.has('ING'));
assert.deepEqual(
  [...P.toggleSemester(ninth, 9).approved].filter((c) => curso.byCode.get(c)!.semester === 9),
  ['LIB'],
);
assert(!P.approvedFromLast(new Set(['EST'])).earlier.some(curso.isOptional));
assert.equal(curso.required.length, 59);
const order = curso
  .semCourses(9)
  .map((c) => c.code)
  .sort(curso.byUpcoming)
  .map(curso.isOptional);
assert.equal(order.indexOf(true), order.lastIndexOf(false) + 1);

// boletim do SIGAA, com os nomes sem acento que ele usa (dados fictícios)
const b = new BoletimSigaa(curso).parse(
  '2030.1 ALG000001 ALGEBRA LINEAR 8,0 1 APROVADO SST000002 SAUDE E SEGURANÇA DO TRABALHO 9,0 1 APROVADO LIB000003 LIBRAS 9,0 0 APROVADO CAL000004 CÁLCULO II 1,0 9 REPROVADO',
);
assert.deepEqual([b.approved, b.unknown], [['AGL', 'SST', 'LIB'], []]);
