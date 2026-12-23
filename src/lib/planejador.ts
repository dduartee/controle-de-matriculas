// Regras do app (puras, sem DOM nem React). Termos em GLOSSARY.md.
import { walk, type Curso } from '../campi/curso.ts';
import { DAYS, type Course, type Day, type ScheduleEntry, type Turno } from '../campi/types.ts';

export type Pending =
  | { kind: 'course'; code: string; deps: string[] }
  | { kind: 'semester'; sem: number; deps: string[] }
  | { kind: 'clear' };

/** O que o boletim diz de uma disciplina: período letivo (como no SIGAA, "2026.2") e se ainda está em curso. */
export interface BoletimEntry {
  term: string;
  ongoing: boolean;
}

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

export const emptyState = (): State => ({
  approved: new Set(),
  planned: new Set(),
  waivers: new Set(),
  boletim: new Map(),
  pending: null,
});

export const serialize = (s: State): string =>
  JSON.stringify({
    approved: [...s.approved],
    planned: [...s.planned],
    waivers: [...s.waivers],
    boletim: Object.fromEntries(s.boletim),
  });

/** Parte final do link das escolhidas. Só elas vão no link: nunca aprovadas nem boletim. */
export const toLink = (planned: ReadonlySet<string>): string => `?e=${[...planned].join('.')}`;

export type Status = 'approved' | 'available' | 'blocked';

export interface Block {
  key: string;
  code: string;
  entry: ScheduleEntry;
  /** Primeira e última aula no dia, contando todos os turnos do curso. */
  g0: number;
  g1: number;
}

export interface Clash {
  a: string;
  b: string;
  day: Day;
  start: string;
  end: string;
}

export interface Analysis {
  blocks: Block[];
  clashes: Clash[];
  clashKeys: Set<string>;
}

function overlaps(a: ScheduleEntry, b: ScheduleEntry): boolean {
  if (a.day !== b.day || a.turno !== b.turno || a.s0 > b.s1 || b.s0 > a.s1) return false;
  // "até" × "a partir de" ocupam trechos diferentes do período letivo.
  return !(a.note && b.note && a.note.kind !== b.note.kind);
}

export const entryText = (e: ScheduleEntry): string =>
  `${e.day} ${e.start}–${e.end}${e.note ? ` (${e.note.label})` : ''}`;

export interface Warning {
  kind: 'clash' | 'prereq' | 'waiver' | 'info';
  text: string;
  /** Disciplinas que o aviso oferece tirar da grade. */
  remove: string[];
  /** Escolhida bloqueada, que o estudante pode marcar que vai pedir quebra. */
  waive?: string;
}

export interface Filter {
  show: 'all' | 'available' | 'planned';
  text: string;
  turno: Turno | '';
}

export const fold = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

export type PathNode = 'new' | 'approved' | 'missing';

/**
 * O que o estudante pode fazer num curso. Não guarda nada: cada ação recebe o estado e devolve outro.
 * Os membros são funções de seta para poderem ser passados soltos (`.map(plan.scheduleText)`).
 */
export class Planejador {
  readonly curso: Curso;

  constructor(curso: Curso) {
    this.curso = curso;
  }

  /** Lê o estado salvo, descartando códigos desconhecidos; null se não houver nada válido. */
  parseSaved = (raw: string | null): State | null => {
    if (!raw) return null;
    try {
      const { approved, planned, waivers, boletim } = JSON.parse(raw) as {
        approved?: unknown;
        planned?: unknown;
        waivers?: unknown;
        boletim?: unknown;
      };
      if (!Array.isArray(approved) || !Array.isArray(planned)) return null;
      const known = (x: unknown): x is string => typeof x === 'string' && this.curso.byCode.has(x);
      const a = new Set(approved.filter(known));
      const entries = Object.entries(boletim ?? {}).filter(
        ([c, e]) => known(c) && typeof e?.term === 'string' && typeof e.ongoing === 'boolean',
      );
      const p = new Set(planned.filter(known).filter((x) => !a.has(x)));
      const w = Array.isArray(waivers) ? waivers.filter(known).filter((x) => p.has(x)) : []; // ausente em dados salvos antes de existir
      return { approved: a, planned: p, waivers: new Set(w), boletim: new Map(entries), pending: null };
    } catch {
      return null;
    }
  };

  /** Escolhidas que vieram num link, sem códigos desconhecidos nem repetidos; vazio se não for um link de escolhidas. */
  fromLink = (part: string): string[] =>
    [...new Set((new URLSearchParams(part.slice(1)).get('e') ?? '').split('.'))].filter((c) =>
      this.curso.byCode.has(c),
    );

  /** Troca as escolhidas pelas do link; as que a pessoa já tem aprovadas ficam de fora. */
  replacePlanned = (s: State, codes: readonly string[]): State => ({
    ...s,
    planned: new Set(codes.filter((c) => !s.approved.has(c))),
    waivers: new Set(),
    pending: null,
  });

  missingOf = (s: State, code: string): string[] => this.curso.prereqsOf(code).filter((p) => !s.approved.has(p));

  statusOf = (s: State, code: string): Status =>
    s.approved.has(code) ? 'approved' : this.missingOf(s, code).length ? 'blocked' : 'available';

  /* ---------- ações (devolvem novo estado) ---------- */
  approve = (s: State, codes: readonly string[]): State => {
    const approved = new Set(s.approved);
    const planned = new Set(s.planned);
    for (const c of [...codes, ...walk(codes, this.curso.prereqsOf)]) {
      approved.add(c);
      planned.delete(c);
    }
    return { ...s, approved, planned, pending: null };
  };

  approveAll = this.approve;

  /** Troca as aprovadas pelas do boletim, sem deduzir pré-requisitos: o boletim é a fonte. */
  replaceApproved = (s: State, codes: readonly string[], boletim: State['boletim']): State => {
    const approved = new Set(codes);
    return { ...s, approved, planned: new Set([...s.planned].filter((c) => !approved.has(c))), boletim, pending: null };
  };

  /** Contada como aprovada, mas ainda em curso no boletim. */
  isExpected = (s: State, code: string): boolean => s.approved.has(code) && !!s.boletim.get(code)?.ongoing;

  /** Das mais avançadas: `prereqs` é certo; `earlier` (o resto dos semestres anteriores) é palpite a confirmar. */
  approvedFromLast = (last: ReadonlySet<string>): { prereqs: string[]; earlier: string[] } => {
    const before = walk([...last], this.curso.prereqsOf);
    // Uma marcada que é pré-requisito de outra marcada não puxa o corte dos semestres anteriores para trás.
    const first = Math.min(...[...last].filter((c) => !before.has(c)).map((c) => this.curso.byCode.get(c)!.semester));
    const rest = this.curso.courses.filter((c) => !last.has(c.code));
    return {
      prereqs: rest.filter((c) => before.has(c.code)).map((c) => c.code),
      earlier: last.size
        ? rest.filter((c) => !before.has(c.code) && !c.optional && c.semester < first).map((c) => c.code)
        : [],
    };
  };

  unapprove = (s: State, codes: readonly string[]): State => {
    const drop = new Set(codes);
    return { ...s, approved: new Set([...s.approved].filter((c) => !drop.has(c))), pending: null };
  };

  approvedDependents = (s: State, codes: readonly string[]): string[] => {
    const own = new Set(codes);
    return [...walk(codes, (x) => this.curso.dependentsOf(x).filter((d) => s.approved.has(d)))].filter(
      (d) => !own.has(d),
    );
  };

  /** Aprova com os pré-requisitos; desaprovar com dependentes aprovadas pede confirmação. */
  toggleApproved = (s: State, code: string): State => {
    if (!s.approved.has(code)) return this.approve(s, [code]);
    const deps = this.approvedDependents(s, [code]);
    return deps.length ? { ...s, pending: { kind: 'course', code, deps } } : this.unapprove(s, [code]);
  };

  toggleSemester = (s: State, sem: number): State => {
    const codes = this.curso.requiredIn(sem);
    if (!codes.every((c) => s.approved.has(c))) return this.approve(s, codes);
    const deps = this.approvedDependents(s, codes);
    return deps.length ? { ...s, pending: { kind: 'semester', sem, deps } } : this.unapprove(s, codes);
  };

  requestClear = (s: State): State => {
    return s.approved.size || s.planned.size ? { ...s, pending: { kind: 'clear' } } : s;
  };

  resolvePending = (s: State, scope: ConfirmScope): State => {
    const p = s.pending;
    if (!p || scope === 'cancel') return { ...s, pending: null };
    if (p.kind === 'clear') return emptyState();
    const own = p.kind === 'course' ? [p.code] : this.curso.requiredIn(p.sem);
    return this.unapprove(s, scope === 'deps' ? [...own, ...p.deps] : own);
  };

  togglePlanned = (s: State, code: string): State => {
    const planned = new Set(s.planned);
    if (!planned.delete(code) && !s.approved.has(code)) planned.add(code);
    return { ...s, planned, waivers: new Set([...s.waivers].filter((c) => c !== code)) };
  };

  toggleWaiver = (s: State, code: string): State => {
    const waivers = new Set(s.waivers);
    if (!waivers.delete(code)) waivers.add(code);
    return { ...s, waivers };
  };

  /** Escolhida bloqueada para a qual o estudante vai pedir quebra: segue bloqueada, mas o aviso deixa de ser grave. */
  isWaived = (s: State, code: string): boolean =>
    s.waivers.has(code) && s.planned.has(code) && this.missingOf(s, code).length > 0;

  analyze = (codes: Iterable<string>): Analysis => {
    const blocks = [...codes].flatMap((code) =>
      (this.curso.byCode.get(code)?.schedule ?? []).map((entry, i): Block => {
        const off = this.curso.startOf(entry.turno);
        return { key: `${code}:${i}`, code, entry, g0: off + entry.s0, g1: off + entry.s1 };
      }),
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
  };

  /** Choques que `code` tem, ou teria, com as escolhidas. */
  clashesOf = (s: State, code: string): Clash[] =>
    this.analyze(new Set([...s.planned, code])).clashes.filter((c) => c.a === code || c.b === code);

  /** Faixas lado a lado para blocos que se cruzam no mesmo dia. */
  lanesOf = (blocks: readonly Block[]): Map<string, { lane: number; of: number }> => {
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
  };

  lessonsPerWeek = (codes: Iterable<string>): number =>
    [...codes].flatMap((c) => this.curso.byCode.get(c)?.schedule ?? []).reduce((n, e) => n + e.s1 - e.s0 + 1, 0);

  scheduleText = (c: Course): string =>
    c.hasSchedule ? c.schedule.map(entryText).join(' · ') : `sem horário em ${this.curso.semesterLabel}`;

  /** Lista para colar em outro lugar na hora da matrícula. */
  planText = (s: State): string =>
    [...s.planned]
      .map((code) => `${this.curso.nameOf(code)} — ${this.scheduleText(this.curso.byCode.get(code)!)}`)
      .join('\n');

  warningsOf = (s: State): Warning[] => {
    const out: Warning[] = this.analyze(s.planned).clashes.map((c) => ({
      kind: 'clash',
      text: `${this.curso.nameOf(c.a)} × ${this.curso.nameOf(c.b)}: ${c.day} ${c.start}–${c.end}`,
      remove: [c.a, c.b],
    }));
    const info = (text: string) => out.push({ kind: 'info', text, remove: [] });
    for (const code of s.planned) {
      const c = this.curso.byCode.get(code)!;
      const { name } = c;
      const miss = this.missingOf(s, code);
      if (miss.length)
        out.push({
          kind: this.isWaived(s, code) ? 'waiver' : 'prereq',
          text: `Para cursar ${name}, ${miss.length === 1 ? 'falta' : 'faltam'} ${this.curso.namesOf(miss)}.`,
          remove: [code],
          waive: code,
        });
      if (!c.hasSchedule) info(`${name} não tem horário em ${this.curso.semesterLabel}. Confirme com a coordenação.`);
      if (c.minSemester)
        info(`${name} só pode ser cursada a partir do ${c.minSemester}º semestre. Confira se você já chegou lá.`);
      for (const q of c.corequisites)
        if (!s.approved.has(q) && !s.planned.has(q))
          info(`${name} deve ser cursada junto com ${this.curso.nameOf(q)} ou depois dela.`);
    }
    for (const code of s.approved) {
      const miss = this.missingOf(s, code);
      if (miss.length)
        info(
          `${this.curso.nameOf(code)} está aprovada, mas ${miss.length === 1 ? 'falta' : 'faltam'} ${this.curso.namesOf(miss)}. Esqueceu de marcar?`,
        );
    }
    const weight = { clash: 0, prereq: 1, waiver: 2, info: 3 };
    return out.sort((a, b) => weight[a.kind] - weight[b.kind]);
  };

  matches = (s: State, c: Course, f: Filter): boolean => {
    if (f.show === 'available' && this.statusOf(s, c.code) !== 'available') return false;
    if (f.show === 'planned' && !s.planned.has(c.code)) return false;
    if (f.turno && !c.schedule.some((e) => e.turno === f.turno)) return false;
    return fold(`${c.code} ${c.name}`).includes(fold(f.text));
  };

  /** O que ainda falta cursar antes da disciplina-objetivo. */
  goalOf = (s: State, code: string): { missing: string[]; available: string[] } => {
    const anc = this.curso.ancestorsOf(code);
    const missing = this.curso.courses.map((c) => c.code).filter((c) => anc.has(c) && !s.approved.has(c));
    return { missing, available: missing.filter((c) => this.statusOf(s, c) === 'available') };
  };

  /** Caminho: escolhidas e todos os pré-requisitos, na ordem em que são descobertos. */
  pathOf = (s: State): Map<string, PathNode> => {
    const out = new Map<string, PathNode>();
    for (const root of s.planned)
      for (const c of [root, ...this.curso.ancestorsOf(root)])
        out.set(c, s.planned.has(c) ? 'new' : s.approved.has(c) ? 'approved' : 'missing');
    return out;
  };
}
