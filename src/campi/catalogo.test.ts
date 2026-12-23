// O que todo curso do catálogo precisa cumprir. Curso novo entra aqui sozinho.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BoletimSigaa } from '../lib/boletim.ts';
import { Planejador, emptyState, serialize, toLink } from '../lib/planejador.ts';
import { CURSOS, cursoEm } from './catalogo.ts';
import { vercelJson } from './rotas.ts';

const unique = (list: readonly unknown[]) =>
  assert.equal(new Set(list).size, list.length, `repetido em ${list.join(', ')}`);

test('endereços, atalhos e chaves não se repetem', () => {
  unique(CURSOS.map((c) => c.path));
  unique(CURSOS.map((c) => c.storageKey));
  unique(CURSOS.map((c) => c.host));
  unique([...CURSOS.flatMap((c) => c.shortcut ?? []), ...new Set(CURSOS.map((c) => c.campus.id)), 'api']);
  for (const c of CURSOS) assert.match(c.path, /^[a-z0-9-]+\/[a-z0-9-]+$/); // vercel.json conta com isso
  assert.equal(cursoEm('lugar/nenhum'), undefined);
});

// Trocar qualquer um destes apaga o que as pessoas salvaram ou quebra links já enviados.
test('o que já foi divulgado não muda', () => {
  const eca = cursoEm('chapeco/eca')!;
  assert.deepEqual(
    [eca.host, eca.storageKey, eca.shortcut],
    ['controle-matriculas-eca.vercel.app', 'planejador-eca:state', 'eca'],
  );
});

test('vercel.json está em dia com o catálogo', () => {
  assert.equal(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'), vercelJson(), 'rode npm run rotas');
});

for (const curso of CURSOS)
  test(curso.path, () => {
    const plan = new Planejador(curso);
    const codes = curso.courses.map((c) => c.code);
    unique(curso.courses.map((c) => c.name));
    assert(existsSync(new URL(`../../public/${curso.image}`, import.meta.url)), `falta public/${curso.image}`);
    assert(
      curso.slots.length > 0 && curso.slots.length === curso.turnos.length * 4,
      'as telas contam com 4 aulas por turno',
    );
    for (const c of Object.values(curso.aliases)) assert(curso.byCode.has(c), c);

    // sábados letivos: há datas do período e toda data cai mesmo num sábado
    const dates = curso.campus.saturdaysIn(curso.semesterLabel);
    assert(dates.length > 0);
    for (const d of dates) {
      const [day, month] = d.split('/').map(Number);
      assert.equal(new Date(Number(curso.semesterLabel.slice(0, 4)), month - 1, day).getDay(), 6, d);
    }

    // cada disciplina: aprovar traz os pré-requisitos, e nada fica faltando
    for (const code of codes) assert.deepEqual(plan.missingOf(plan.toggleApproved(emptyState(), code), code), [], code);
    // completar todos os semestres completa o curso
    const done = curso.sems.reduce((s, sem) => plan.toggleSemester(s, sem), emptyState());
    assert(curso.required.every((c) => done.approved.has(c.code)));

    // link e estado salvo vão e voltam
    const state = { ...emptyState(), planned: new Set(codes) };
    assert.deepEqual(plan.fromLink(toLink(state.planned)), codes);
    assert.deepEqual(plan.parseSaved(serialize(state)), state);

    // o boletim reconhece todas pelo nome, em maiúsculas
    const text = `2030.1 ${curso.courses.map((c, i) => `ABC${String(i).padStart(6, '0')} ${c.name.toUpperCase()} 8,0 1 APROVADO`).join(' ')}`;
    assert.deepEqual(new BoletimSigaa(curso).parse(text), {
      ...new BoletimSigaa(curso).parse(text),
      approved: codes,
      unknown: [],
    });
  });
