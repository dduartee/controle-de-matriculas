// O que todo curso do catálogo precisa cumprir. Curso novo entra aqui sozinho.
import { describe, expect, test } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { BoletimSigaa } from '../lib/boletim.ts';
import { Planejador, emptyState, serialize, toLink } from '../lib/planejador.ts';
import { CURSOS, cursoEm } from './catalogo.ts';
import { vercelJson } from './rotas.ts';

const unique = (list: readonly unknown[]) =>
  expect(new Set(list).size, `repetido em ${list.join(', ')}`).toBe(list.length);

test('endereços, atalhos e chaves não se repetem', () => {
  unique(CURSOS.map((c) => c.path));
  unique(CURSOS.map((c) => c.storageKey));
  unique(CURSOS.map((c) => c.host));
  unique([...CURSOS.flatMap((c) => c.shortcut ?? []), ...new Set(CURSOS.map((c) => c.campus.id)), 'api']);
  for (const c of CURSOS) expect(c.path).toMatch(/^[a-z0-9-]+\/[a-z0-9-]+$/); // vercel.json conta com isso
  expect(cursoEm('lugar/nenhum')).toBe(undefined);
});

// Trocar qualquer um destes apaga o que as pessoas salvaram ou quebra links já enviados.
test('o que já foi divulgado não muda', () => {
  const eca = cursoEm('chapeco/eca')!;
  expect([eca.host, eca.storageKey, eca.shortcut]).toStrictEqual([
    'controle-matriculas-eca.vercel.app',
    'planejador-eca:state',
    'eca',
  ]);
});

test('vercel.json está em dia com o catálogo', () => {
  expect(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'), 'rode npm run rotas').toBe(vercelJson());
});

for (const curso of CURSOS)
  describe(`curso ${curso.path}`, () => {
    const plan = new Planejador(curso);
    const codes = curso.courses.map((c) => c.code);

    test('nomes, imagem, turnos e apelidos', () => {
      unique(curso.courses.map((c) => c.name));
      expect(existsSync(new URL(`../../public/${curso.image}`, import.meta.url)), `falta public/${curso.image}`).toBe(
        true,
      );
      expect(curso.slots.length, 'as telas contam com 4 aulas por turno').toBeGreaterThan(0);
      expect(curso.slots.length, 'as telas contam com 4 aulas por turno').toBe(curso.turnos.length * 4);
      for (const c of Object.values(curso.aliases)) expect(curso.byCode.has(c), c).toBe(true);
    });

    test('sábados letivos: há datas do período, e todas caem num sábado', () => {
      const dates = curso.campus.saturdaysIn(curso.semesterLabel);
      expect(dates.length).toBeGreaterThan(0);
      for (const d of dates) {
        const [day, month] = d.split('/').map(Number);
        expect(new Date(Number(curso.semesterLabel.slice(0, 4)), month - 1, day).getDay(), d).toBe(6);
      }
    });

    test('aprovar traz os pré-requisitos, e completar os semestres completa o curso', () => {
      for (const code of codes)
        expect(plan.missingOf(plan.toggleApproved(emptyState(), code), code), code).toStrictEqual([]);
      const done = curso.sems.reduce((s, sem) => plan.toggleSemester(s, sem), emptyState());
      expect(curso.required.every((c) => done.approved.has(c.code))).toBe(true);
    });

    test('link e estado salvo vão e voltam', () => {
      const state = { ...emptyState(), planned: new Set(codes) };
      expect(plan.fromLink(toLink(state.planned))).toStrictEqual(codes);
      expect(plan.parseSaved(serialize(state))).toStrictEqual(state);
    });

    test('o boletim reconhece todas pelo nome, em maiúsculas', () => {
      const text = `2030.1 ${curso.courses.map((c, i) => `ABC${String(i).padStart(6, '0')} ${c.name.toUpperCase()} 8,0 1 APROVADO`).join(' ')}`;
      expect(new BoletimSigaa(curso).parse(text)).toStrictEqual({
        ...new BoletimSigaa(curso).parse(text),
        approved: codes,
        unknown: [],
      });
    });
  });
