// Confere o dados.json de cada curso do catálogo: formato e coerência.
import { readFileSync } from 'node:fs';
import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { CURSOS } from '../src/campi/catalogo.ts';
import type { Curso } from '../src/campi/curso.ts';
import type { CursoDados } from '../src/campi/types.ts';

const read = (path: string): unknown =>
  JSON.parse(readFileSync(new URL(`../src/campi/${path}`, import.meta.url), 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats.default(ajv);
const validate = ajv.compile(read('schema.json') as object);

function problemsOf(curso: Curso): string[] {
  const dados = read(`${curso.path}/dados.json`);
  if (!validate(dados)) return (validate.errors ?? []).map((e) => `${e.instancePath} ${e.message}`);
  const { courses } = dados as CursoDados;
  const out: string[] = [];
  if (curso.byCode.size !== courses.length) out.push('códigos duplicados');
  for (const c of courses) {
    for (const ref of [...c.prerequisites, ...c.corequisites])
      if (!curso.byCode.has(ref)) out.push(`${c.code} -> ${ref} inexistente`);
    if (curso.ancestorsOf(c.code).has(c.code)) out.push(`${c.code}: ciclo em pré-requisitos`);
    if (c.hasSchedule !== c.schedule.length > 0) out.push(`${c.code}: hasSchedule incoerente`);
    for (const e of c.schedule) {
      const own = curso.slots.filter((s) => s.turno === e.turno);
      if (own[e.s0]?.start !== e.start || own[e.s1]?.end !== e.end || e.s0 > e.s1)
        out.push(`${c.code}: horário fora das aulas do câmpus`);
    }
  }
  return out;
}

for (const curso of CURSOS) {
  const problems = problemsOf(curso);
  if (problems.length) {
    console.error(`${curso.path}:`, problems);
    process.exitCode = 1;
  } else
    console.log(
      `${curso.path}: ${curso.courses.length} disciplinas, ${curso.courses.filter((c) => c.hasSchedule).length} com horário.`,
    );
}
