// Quem guardou o arquivo do app continua com os dados em dia: ele busca a versão publicada no repositório.
import { SITE } from '../lib/observability.ts';
import type { PlannerData } from './planner.types.ts';

const DATA_URL = 'https://raw.githubusercontent.com/dduartee/controle-de-matriculas/main/src/data/planner.data.json';
const KEY = 'planejador-eca:dados';

/** Mesma forma e mesmas aulas do app, e nenhuma disciplina a menos; o resto já foi validado antes de publicar. */
export function isUsable(x: unknown, now: PlannerData): x is PlannerData {
  const d = x as PlannerData | null;
  if (!d?.meta || !Array.isArray(d.courses) || JSON.stringify([d.days, d.slots]) !== JSON.stringify([now.days, now.slots])) return false;
  const codes = new Set(d.courses.map((c) => c?.code));
  const text = (...v: unknown[]) => v.every((s) => typeof s === 'string');
  return (
    text(d.meta.generatedAt, d.meta.semesterLabel, d.meta.course) && Array.isArray(d.meta.sources) && text(...d.meta.sources) &&
    now.courses.every((c) => codes.has(c.code)) &&
    d.courses.every((c) =>
      text(c.name) && Number.isInteger(c.semester) && Array.isArray(c.prerequisites) && Array.isArray(c.corequisites) &&
      [...c.prerequisites, ...c.corequisites].every((p) => codes.has(p)) && Array.isArray(c.schedule) && c.hasSchedule === c.schedule.length > 0 &&
      c.schedule.every((e) => now.days.includes(e.day) && text(e.start, e.end, e.room, e.teacher) && e.s0 >= 0 && e.s1 >= e.s0 && e.s1 <= 3)
    )
  );
}

const isNewer = (a: PlannerData, b: PlannerData) => Date.parse(a.meta.generatedAt) > Date.parse(b.meta.generatedAt);

/** Os dados guardados numa visita anterior, se forem mais novos que os do arquivo. */
export function newerData(builtIn: PlannerData): PlannerData {
  if (typeof document === 'undefined') return builtIn;
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return isUsable(saved, builtIn) && isNewer(saved, builtIn) ? saved : builtIn;
  } catch {
    return builtIn;
  }
}

/** Busca os dados publicados; true se guardou uma versão mais nova que `now`. Sem internet, false. */
export async function fetchLatest(now: PlannerData): Promise<boolean> {
  if (location.hostname === SITE) return false; // o site já vem com os dados da main: nada a buscar fora
  try {
    const r = await fetch(DATA_URL, { cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer' });
    const data: unknown = r.ok ? await r.json() : null;
    if (!isUsable(data, now) || !isNewer(data, now)) return false;
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
