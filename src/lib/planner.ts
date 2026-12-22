// Regras do app (puras, sem DOM nem React). Termos em GLOSSARY.md.
import { PLANNER } from '../data/index.ts';
import type { Course, Day, ScheduleEntry, Turno } from '../data/planner.types.ts';

export const COURSES: readonly Course[] = PLANNER.courses;
export const BY_CODE = new Map(COURSES.map((c) => [c.code, c]));
const DEPENDENTS = new Map<string, string[]>(COURSES.map((c) => [c.code, []]));
for (const c of COURSES) for (const p of c.prerequisites) DEPENDENTS.get(p)?.push(c.code);
export const SEMS: readonly number[] = [...new Set(COURSES.map((c) => c.semester))].sort((a, b) => a - b);

export const nameOf = (code: string): string => BY_CODE.get(code)?.name ?? code;
/** Nomes por extenso; acima de `max`, resume o resto ("e mais 4"). */
export const namesOf = (codes: readonly string[], max = Infinity): string =>
  codes.slice(0, max).map(nameOf).join(', ') + (codes.length > max ? ` e mais ${codes.length - max}` : '');
export const { days: DAYS, slots: SLOTS, meta: META } = PLANNER;

/** Calendário acadêmico 2027 do câmpus Chapecó, que avisa que estas datas podem ser ajustadas. */
export const CALENDAR_URL = 'https://www.ifsc.edu.br/web/campus-chapeco/calendario-academico';
export const SATURDAYS: Record<string, readonly string[]> = {
  '2027/1': ['15/5', '19/6'],
  '2027/2': ['28/8', '11/9', '25/9', '16/10', '6/11'],
};

/* ---------- estado ---------- */

export type Pending =
  | { kind: 'course'; code: string; deps: string[] }
  | { kind: 'semester'; sem: number; deps: string[] }
  | { kind: 'clear' };

/** O que o boletim diz de uma disciplina: período letivo (como no SIGAA, "2026.2") e se ainda está em curso. */
export interface BoletimEntry { term: string; ongoing: boolean }

export interface State {
  approved: ReadonlySet<string>;
  planned: ReadonlySet<string>;
  /** Escolhidas para as quais o estudante diz que vai pedir quebra de pré-requisito. */
  waivers: ReadonlySet<string>;
  /** Vazio enquanto não houver boletim importado. */
  boletim: ReadonlyMap<string, BoletimEntry>;
  /** Ação que espera confirmação do estudante. */
  pending: Pending | null;
}

export type ConfirmScope = 'only' | 'deps' | 'cancel';

export const emptyState = (): State => ({ approved: new Set(), planned: new Set(), waivers: new Set(), boletim: new Map(), pending: null });

/** Lê o estado salvo, descartando códigos desconhecidos; null se não houver nada válido. */
export function parseSaved(raw: string | null): State | null {
  if (!raw) return null;
  try {
    const { approved, planned, waivers, boletim } = JSON.parse(raw) as { approved?: unknown; planned?: unknown; waivers?: unknown; boletim?: unknown };
    if (!Array.isArray(approved) || !Array.isArray(planned)) return null;
    const known = (x: unknown): x is string => typeof x === 'string' && BY_CODE.has(x);
    const a = new Set(approved.filter(known));
    const entries = Object.entries(boletim ?? {}).filter(([c, e]) => known(c) && typeof e?.term === 'string' && typeof e.ongoing === 'boolean');
    const p = new Set(planned.filter(known).filter((x) => !a.has(x)));
    const w = Array.isArray(waivers) ? waivers.filter(known).filter((x) => p.has(x)) : []; // ausente em dados salvos antes de existir
    return { approved: a, planned: p, waivers: new Set(w), boletim: new Map(entries), pending: null };
  } catch {
    return null;
  }
}

export const serialize = (s: State): string => 
  JSON.stringify({ approved: [...s.approved], planned: [...s.planned], waivers: [...s.waivers], boletim: Object.fromEntries(s.boletim) });

/** Parte final do link das escolhidas. Só elas vão no link: nunca aprovadas nem boletim. */
export const toLink = (planned: ReadonlySet<string>): string => `?e=${[...planned].join('.')}`;

/** Escolhidas que vieram num link, sem códigos desconhecidos nem repetidos; vazio se não for um link de escolhidas. */
export const fromLink = (part: string): string[] =>
  [...new Set((new URLSearchParams(part.slice(1)).get('e') ?? '').split('.'))].filter((c) => BY_CODE.has(c));

/** Troca as escolhidas pelas do link; as que a pessoa já tem aprovadas ficam de fora. */
export const replacePlanned = (s: State, codes: readonly string[]): State => ({ ...s, planned: new Set(codes.filter((c) => !s.approved.has(c))), waivers: new Set(), pending: null });

/* ---------- vínculos ---------- */

function walk(starts: readonly string[], next: (x: string) => readonly string[]): Set<string> {
  const out = new Set<string>();
  const queue = starts.flatMap(next);
  for (let x = queue.shift(); x !== undefined; x = queue.shift()) {
    if (out.has(x)) continue;
    out.add(x);
    queue.push(...next(x));
  }
  return out;
}

const prereqsOf = (code: string): readonly string[] => BY_CODE.get(code)?.prerequisites ?? [];
export const dependentsOf = (code: string): readonly string[] => DEPENDENTS.get(code) ?? [];
export const ancestorsOf = (code: string): Set<string> => walk([code], prereqsOf);
export const descendantsOf = (code: string): Set<string> => walk([code], dependentsOf);
export const semCourses = (sem: number): Course[] => COURSES.filter((c) => c.semester === sem);

const chainLength = new Map<string, number>();
/** Quantas disciplinas em sequência ainda vêm depois desta (0 = nenhuma depende dela). */
export function chainLengthOf(code: string): number {
  let n = chainLength.get(code);
  if (n === undefined) {
    n = Math.max(0, ...dependentsOf(code).map((d) => 1 + chainLengthOf(d)));
    chainLength.set(code, n);
  }
  return n;
}
/** Maior sequência de dependentes primeiro; empate: mais dependentes no total. */
export const byChain = (a: string, b: string): number =>
  chainLengthOf(b) - chainLengthOf(a) || descendantsOf(b).size - descendantsOf(a).size;

const isExtension = (code: string): boolean => nameOf(code).startsWith('Atividades de Extensão');
/** Ordem dentro do semestre em Próximas: Atividades de Extensão sempre na frente, depois a maior sequência. */
export const byUpcoming = (a: string, b: string): number => Number(isExtension(b)) - Number(isExtension(a)) || byChain(a, b);

export const missingOf = (s: State, code: string): string[] => prereqsOf(code).filter((p) => !s.approved.has(p));

export type Status = 'approved' | 'available' | 'blocked';
export const statusOf = (s: State, code: string): Status =>
  s.approved.has(code) ? 'approved' : missingOf(s, code).length ? 'blocked' : 'available';

/* ---------- ações (devolvem novo estado) ---------- */

function approve(s: State, codes: readonly string[]): State {
  const approved = new Set(s.approved);
  const planned = new Set(s.planned);
  for (const c of [...codes, ...walk(codes, prereqsOf)]) {
    approved.add(c);
    planned.delete(c);
  }
  return { ...s, approved, planned, pending: null };
}

export const approveAll = approve;

/** Troca as aprovadas pelas do boletim, sem deduzir pré-requisitos: o boletim é a fonte. */
export const replaceApproved = (s: State, codes: readonly string[], boletim: State['boletim']): State => {
  const approved = new Set(codes);
  return { ...s, approved, planned: new Set([...s.planned].filter((c) => !approved.has(c))), boletim, pending: null };
};

/** Contada como aprovada, mas ainda em curso no boletim. */
export const isExpected = (s: State, code: string): boolean => s.approved.has(code) && !!s.boletim.get(code)?.ongoing;

/** Das mais avançadas: `prereqs` é certo; `earlier` (o resto dos semestres anteriores) é palpite a confirmar. */
export function approvedFromLast(last: ReadonlySet<string>): { prereqs: string[]; earlier: string[] } {
  const before = walk([...last], prereqsOf);
  // Uma marcada que é pré-requisito de outra marcada não puxa o corte dos semestres anteriores para trás.
  const first = Math.min(...[...last].filter((c) => !before.has(c)).map((c) => BY_CODE.get(c)!.semester));
  const rest = COURSES.filter((c) => !last.has(c.code));
  return {
    prereqs: rest.filter((c) => before.has(c.code)).map((c) => c.code),
    earlier: last.size ? rest.filter((c) => !before.has(c.code) && c.semester < first).map((c) => c.code) : [],
  };
}

function unapprove(s: State, codes: readonly string[]): State {
  const drop = new Set(codes);
  return { ...s, approved: new Set([...s.approved].filter((c) => !drop.has(c))), pending: null };
}

function approvedDependents(s: State, codes: readonly string[]): string[] {
  const own = new Set(codes);
  return [...walk(codes, (x) => dependentsOf(x).filter((d) => s.approved.has(d)))].filter((d) => !own.has(d));
}

/** Aprova com os pré-requisitos; desaprovar com dependentes aprovadas pede confirmação. */
export function toggleApproved(s: State, code: string): State {
  if (!s.approved.has(code)) return approve(s, [code]);
  const deps = approvedDependents(s, [code]);
  return deps.length ? { ...s, pending: { kind: 'course', code, deps } } : unapprove(s, [code]);
}

export function toggleSemester(s: State, sem: number): State {
  const codes = semCourses(sem).map((c) => c.code);
  if (!codes.every((c) => s.approved.has(c))) return approve(s, codes);
  const deps = approvedDependents(s, codes);
  return deps.length ? { ...s, pending: { kind: 'semester', sem, deps } } : unapprove(s, codes);
}

export function requestClear(s: State): State {
  return s.approved.size || s.planned.size ? { ...s, pending: { kind: 'clear' } } : s;
}

export function resolvePending(s: State, scope: ConfirmScope): State {
  const p = s.pending;
  if (!p || scope === 'cancel') return { ...s, pending: null };
  if (p.kind === 'clear') return emptyState();
  const own = p.kind === 'course' ? [p.code] : semCourses(p.sem).map((c) => c.code);
  return unapprove(s, scope === 'deps' ? [...own, ...p.deps] : own);
}

export function togglePlanned(s: State, code: string): State {
  const planned = new Set(s.planned);
  if (!planned.delete(code) && !s.approved.has(code)) planned.add(code);
  return { ...s, planned, waivers: new Set([...s.waivers].filter((c) => c !== code)) };
}

export function toggleWaiver(s: State, code: string): State {
  const waivers = new Set(s.waivers);
  if (!waivers.delete(code)) waivers.add(code);
  return { ...s, waivers };
}

/** Escolhida bloqueada para a qual o estudante vai pedir quebra: segue bloqueada, mas o aviso deixa de ser grave. */
export const isWaived = (s: State, code: string): boolean => s.waivers.has(code) && s.planned.has(code) && missingOf(s, code).length > 0;

/* ---------- grade ---------- */

export interface Block {
  key: string;
  code: string;
  entry: ScheduleEntry;
  /** Primeira e última aula no dia (0–3 manhã, 4–7 tarde). */
  g0: number;
  g1: number;
}
export interface Clash { a: string; b: string; day: Day; start: string; end: string }
export interface Analysis { blocks: Block[]; clashes: Clash[]; clashKeys: Set<string> }

function overlaps(a: ScheduleEntry, b: ScheduleEntry): boolean {
  if (a.day !== b.day || a.turno !== b.turno || a.s0 > b.s1 || b.s0 > a.s1) return false;
  // "até" × "a partir de" ocupam trechos diferentes do período letivo.
  return !(a.note && b.note && a.note.kind !== b.note.kind);
}

export function analyze(codes: Iterable<string>): Analysis {
  const blocks = [...codes].flatMap((code) =>
    (BY_CODE.get(code)?.schedule ?? []).map((entry, i): Block => {
      const off = entry.turno === 'Vespertino' ? 4 : 0;
      return { key: `${code}:${i}`, code, entry, g0: off + entry.s0, g1: off + entry.s1 };
    })
  );
  const clashes = new Map<string, Clash>();
  const clashKeys = new Set<string>();
  blocks.forEach((a, i) => {
    for (const b of blocks.slice(i + 1)) {
      if (a.code === b.code || !overlaps(a.entry, b.entry)) continue;
      clashKeys.add(a.key).add(b.key);
      const start = a.entry.start > b.entry.start ? a.entry.start : b.entry.start;
      const end = a.entry.end < b.entry.end ? a.entry.end : b.entry.end;
      const day = a.entry.day;
      clashes.set([a.code, b.code, day, start].join(), { a: a.code, b: b.code, day, start, end });
    }
  });
  return { blocks, clashes: [...clashes.values()], clashKeys };
}

/** Choques que `code` tem, ou teria, com as escolhidas. */
export const clashesOf = (s: State, code: string): Clash[] =>
  analyze(new Set([...s.planned, code])).clashes.filter((c) => c.a === code || c.b === code);

/** Faixas lado a lado para blocos que se cruzam no mesmo dia. */
export function lanesOf(blocks: readonly Block[]): Map<string, { lane: number; of: number }> {
  const out = new Map<string, { lane: number; of: number }>();
  for (const day of DAYS) {
    let group: { key: string; lane: number }[] = [];
    let ends: number[] = [];
    const flush = () => {
      for (const g of group) out.set(g.key, { lane: g.lane, of: ends.length });
      group = [];
      ends = [];
    };
    for (const b of blocks.filter((x) => x.entry.day === day).sort((x, y) => x.g0 - y.g0 || x.g1 - y.g1)) {
      if (ends.every((e) => e < b.g0)) flush();
      const free = ends.findIndex((e) => e < b.g0);
      const lane = free === -1 ? ends.length : free;
      ends[lane] = b.g1;
      group.push({ key: b.key, lane });
    }
    flush();
  }
  return out;
}

export const lessonsPerWeek = (codes: Iterable<string>): number =>
  [...codes].flatMap((c) => BY_CODE.get(c)?.schedule ?? []).reduce((n, e) => n + e.s1 - e.s0 + 1, 0);

export const entryText = (e: ScheduleEntry): string => `${e.day} ${e.start}–${e.end}${e.note ? ` (${e.note.label})` : ''}`;
export const scheduleText = (c: Course): string =>
  c.hasSchedule ? c.schedule.map(entryText).join(' · ') : `sem horário em ${META.semesterLabel}`;

/** Mostra os códigos de horário do SIGAA na etapa 3 e na colinha. Desligado até conferir a regra com o SIGAA do IFSC. */
export const SHOW_SIGAA: boolean = false;
/** Letra do turno no código de horário do SIGAA. */
export const SIGAA_TURNO: Record<Turno, string> = { Matutino: 'M', Vespertino: 'T' };
/** Número do dia no SIGAA: segunda é 2, sexta é 6. */
export const sigaaDay = (day: Day): number => DAYS.indexOf(day) + 2;

export interface SigaaTime { code: string; days: Day[]; entry: ScheduleEntry }
/** Horários no padrão do SIGAA, dias + turno + aulas: quarta e quinta, 3ª e 4ª aulas da tarde = 45T34. */
export function sigaaTimes(c: Course): SigaaTime[] {
  const groups = new Map<string, { days: Set<Day>; entry: ScheduleEntry }>();
  for (const e of c.schedule) {
    const key = SIGAA_TURNO[e.turno] + SLOTS.slice(e.s0, e.s1 + 1).map((_, i) => e.s0 + i + 1).join('');
    const g = groups.get(key);
    if (g) g.days.add(e.day);
    else groups.set(key, { days: new Set([e.day]), entry: e });
  }
  return [...groups].map(([key, { days, entry }]) => {
    const sorted = DAYS.filter((d) => days.has(d));
    return { code: sorted.map(sigaaDay).join('') + key, days: sorted, entry };
  });
}
export const sigaaCode = (c: Course): string => sigaaTimes(c).map((t) => t.code).join(' ');

/** Lista para colar em outro lugar na hora da matrícula. */
export const planText = (s: State): string =>
  [...s.planned].map((code) => `${nameOf(code)} — ${scheduleText(BY_CODE.get(code)!)}`).join('\n');

/* ---------- avisos ---------- */

export interface Warning {
  kind: 'clash' | 'prereq' | 'waiver' | 'info';
  text: string;
  /** Disciplinas que o aviso oferece tirar da grade. */
  remove: string[];
  /** Escolhida bloqueada, que o estudante pode marcar que vai pedir quebra. */
  waive?: string;
}

export function warningsOf(s: State): Warning[] {
  const out: Warning[] = analyze(s.planned).clashes.map((c) => ({
    kind: 'clash',
    text: `${nameOf(c.a)} × ${nameOf(c.b)}: ${c.day} ${c.start}–${c.end}`,
    remove: [c.a, c.b],
  }));
  const info = (text: string) => out.push({ kind: 'info', text, remove: [] });
  for (const code of s.planned) {
    const c = BY_CODE.get(code)!;
    const { name } = c;
    const miss = missingOf(s, code);
    if (miss.length) out.push({ kind: isWaived(s, code) ? 'waiver' : 'prereq', text: `Para cursar ${name}, falta ${namesOf(miss)}.`, remove: [code], waive: code });
    if (!c.hasSchedule) info(`${name} não tem horário em ${META.semesterLabel}. Confirme com a coordenação.`);
    if (c.minSemester) info(`${name} só pode ser cursada a partir do ${c.minSemester}º semestre. Confira se você já chegou lá.`);
    for (const q of c.corequisites)
      if (!s.approved.has(q) && !s.planned.has(q)) info(`${name} deve ser cursada junto com ${nameOf(q)} ou depois dela.`);
  }
  for (const code of s.approved) {
    const miss = missingOf(s, code);
    if (miss.length) info(`${nameOf(code)} está aprovada, mas falta ${namesOf(miss)}. Esqueceu de marcar?`);
  }
  const weight = { clash: 0, prereq: 1, waiver: 2, info: 3 };
  return out.sort((a, b) => weight[a.kind] - weight[b.kind]);
}

/* ---------- filtros, objetivo e caminho ---------- */

export interface Filter { show: 'all' | 'available' | 'planned'; text: string; turno: Turno | '' }

export const fold = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

export function matches(s: State, c: Course, f: Filter): boolean {
  if (f.show === 'available' && statusOf(s, c.code) !== 'available') return false;
  if (f.show === 'planned' && !s.planned.has(c.code)) return false;
  if (f.turno && !c.schedule.some((e) => e.turno === f.turno)) return false;
  return fold(`${c.code} ${c.name}`).includes(fold(f.text));
}

/** O que ainda falta cursar antes da disciplina-objetivo. */
export function goalOf(s: State, code: string): { missing: string[]; available: string[] } {
  const anc = ancestorsOf(code);
  const missing = COURSES.map((c) => c.code).filter((c) => anc.has(c) && !s.approved.has(c));
  return { missing, available: missing.filter((c) => statusOf(s, c) === 'available') };
}

export type PathNode = 'new' | 'approved' | 'missing';

/** Caminho: escolhidas e todos os pré-requisitos, na ordem em que são descobertos. */
export function pathOf(s: State): Map<string, PathNode> {
  const out = new Map<string, PathNode>();
  for (const root of s.planned)
    for (const c of [root, ...ancestorsOf(root)])
      out.set(c, s.planned.has(c) ? 'new' : s.approved.has(c) ? 'approved' : 'missing');
  return out;
}
