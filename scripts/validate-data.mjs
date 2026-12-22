import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const readJson = (p) => JSON.parse(readFileSync(resolve(root, p), 'utf8'));

const schema = readJson('src/data/planner.schema.json');
const data = readJson('src/data/planner.data.json');

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validate = ajv.compile(schema);
if (!validate(data)) {
  console.error('planner.data.json NÃO confere com planner.schema.json:');
  console.error(JSON.stringify(validate.errors, null, 2));
  process.exit(1);
}

const problems = [];
const codes = new Set(data.courses.map((c) => c.code));
if (codes.size !== data.courses.length) problems.push('códigos duplicados em courses');
for (const c of data.courses) {
  for (const ref of [...c.prerequisites, ...c.corequisites]) {
    if (!codes.has(ref)) problems.push(`${c.code} -> ${ref} inexistente`);
    if (ref === c.code) problems.push(`${c.code} depende de si mesma`);
  }
  if (c.hasSchedule !== c.schedule.length > 0) problems.push(`${c.code}: hasSchedule incoerente`);
  for (const e of c.schedule) {
    const a = data.slots.find((s) => s.id === (e.turno === 'Matutino' ? 'M' : 'V') + (e.s0 + 1));
    const b = data.slots.find((s) => s.id === (e.turno === 'Matutino' ? 'M' : 'V') + (e.s1 + 1));
    if (!a || !b || a.start !== e.start || b.end !== e.end) problems.push(`${c.code}: horário fora dos slots`);
  }
}
if (problems.length) {
  console.error('Inconsistências:', problems);
  process.exit(1);
}
// Ciclo em pré-requisitos.
const state = new Map();
const byCode = new Map(data.courses.map((c) => [c.code, c]));
const visit = (code) => {
  if (state.get(code) === 2) return false;
  if (state.get(code) === 1) return true;
  state.set(code, 1);
  const cycle = (byCode.get(code)?.prerequisites ?? []).some(visit);
  state.set(code, 2);
  return cycle;
};
if (data.courses.some((c) => visit(c.code))) {
  console.error('Ciclo em pré-requisitos.');
  process.exit(1);
}

const withSchedule = data.courses.filter((c) => c.hasSchedule).length;
const entries = data.courses.reduce((n, c) => n + c.schedule.length, 0);
console.log(
  `OK: ${data.courses.length} disciplinas, ${withSchedule} com horário, ${entries} entradas de horário, ${data.courses.length - withSchedule} sem horário.`
);
