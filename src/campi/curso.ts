import type { Campus } from './campus.ts';
import type { Course, CursoDados, Slot, Turno } from './types.ts';

export interface CursoConfig {
  campus: Campus;
  /** Pasta do curso dentro da do câmpus. */
  id: string;
  name: string;
  /** Nome na tela: a palavra do meio sai riscada, brincadeira com o nome do curso. */
  brand: readonly [string, string, string];
  headline: (semester: string) => string;
  /** Turnos com aula, na ordem do dia. */
  turnos: readonly Turno[];
  /** Número do curso no SIGAA público. */
  sigaaId: number;
  /** Desenho em 48 × 48, numa cor só (currentColor): topo, ícone da aba, colinha e prévia do link. */
  logo: string;
  /** Imagem da prévia do link do site, em public/. */
  image: string;
  dados: CursoDados;
  /** Domínio próprio: a raiz dele abre este curso. Não troque um já divulgado: o que cada pessoa salvou fica preso a ele. */
  host: string;
  /** Endereço curto na raiz do site (/eca). Não reaproveite um que já foi divulgado. */
  shortcut?: string;
  /** Só para quem já salvava com outra chave: trocar apaga o que a pessoa marcou. */
  storageKey?: string;
  /** Nomes que o boletim usa para uma disciplina, quando não são os do app. */
  aliases?: Readonly<Record<string, string>>;
}

/** Tudo que se alcança a partir de `starts`, sem eles, a menos que haja caminho de volta. */
export function walk(starts: readonly string[], next: (x: string) => readonly string[]): Set<string> {
  const out = new Set<string>();
  const queue = starts.flatMap(next);
  for (let x = queue.shift(); x !== undefined; x = queue.shift()) {
    if (out.has(x)) continue;
    out.add(x);
    queue.push(...next(x));
  }
  return out;
}

/**
 * Um curso num câmpus: disciplinas, vínculos entre elas e turnos. Só fatos; o que o estudante pode fazer fica em `Planejador`.
 * O que muda entre cursos é configuração. Faça uma subclasse só se um curso tiver uma regra que os outros não têm.
 */
export class Curso {
  readonly campus: Campus;
  readonly id: string;
  readonly name: string;
  readonly brand: CursoConfig['brand'];
  readonly headline: string;
  readonly logo: string;
  readonly image: string;
  readonly host: string;
  readonly shortcut: string | undefined;
  readonly storageKey: string;
  readonly sigaaId: number;
  readonly aliases: Readonly<Record<string, string>>;
  readonly semesterLabel: string;
  readonly sources: readonly string[];

  readonly courses: readonly Course[];
  readonly byCode: ReadonlyMap<string, Course>;
  readonly sems: readonly number[];
  /** As que completam o semestre e o curso: optativas ficam de fora, porque ninguém cursa todas. */
  readonly required: readonly Course[];
  readonly turnos: readonly Turno[];
  readonly slots: readonly Slot[];
  readonly #dependents: ReadonlyMap<string, string[]>;

  constructor(c: CursoConfig) {
    const { courses, semesterLabel, sources } = c.dados;
    this.campus = c.campus;
    this.id = c.id;
    this.name = c.name;
    this.brand = c.brand;
    this.headline = c.headline(semesterLabel);
    this.logo = c.logo;
    this.image = c.image;
    this.host = c.host;
    this.shortcut = c.shortcut;
    this.storageKey = c.storageKey ?? `controle-matriculas:${this.path}`;
    this.sigaaId = c.sigaaId;
    this.aliases = c.aliases ?? {};
    this.semesterLabel = semesterLabel;
    this.sources = sources;
    this.courses = courses;
    this.byCode = new Map(courses.map((x) => [x.code, x]));
    this.sems = [...new Set(courses.map((x) => x.semester))].sort((a, b) => a - b);
    this.required = courses.filter((x) => !x.optional);
    this.turnos = c.turnos;
    this.slots = c.campus.slots.filter((s) => c.turnos.includes(s.turno)).map((s, index) => ({ ...s, index }));
    const dependents = new Map<string, string[]>(courses.map((x) => [x.code, []]));
    for (const x of courses) for (const p of x.prerequisites) dependents.get(p)?.push(x.code);
    this.#dependents = dependents;
  }

  /** Pasta do curso no site, sem barra no começo: "chapeco/eca". A mesma em qualquer domínio. */
  get path(): string {
    return `${this.campus.id}/${this.id}`;
  }
  get sigaaUrl(): string {
    return `https://sigaa.ifsc.edu.br/sigaa/public/curso/curriculo.jsf?lc=pt_BR&id=${this.sigaaId}`;
  }

  /* As funções abaixo são de seta para poderem ser passadas soltas: `codes.map(curso.nameOf)`. */

  nameOf = (code: string): string => this.byCode.get(code)?.name ?? code;
  /** Nomes por extenso; acima de `max`, resume o resto ("e mais 4"). */
  namesOf = (codes: readonly string[], max = Infinity): string =>
    codes.slice(0, max).map(this.nameOf).join(', ') + (codes.length > max ? ` e mais ${codes.length - max}` : '');
  isOptional = (code: string): boolean => !!this.byCode.get(code)?.optional;
  semCourses = (sem: number): Course[] => this.courses.filter((c) => c.semester === sem);
  /** Códigos que completam o semestre. */
  requiredIn = (sem: number): string[] => this.required.filter((c) => c.semester === sem).map((c) => c.code);

  /** Posição, no dia, da primeira aula do turno. */
  startOf = (turno: Turno): number => this.slots.findIndex((s) => s.turno === turno);
  /** Primeira aula de um turno que vem depois de outro: a semana ganha um espaço ali. */
  opensTurno = (slot: number): boolean => slot > 0 && this.slots[slot].turno !== this.slots[slot - 1].turno;

  prereqsOf = (code: string): readonly string[] => this.byCode.get(code)?.prerequisites ?? [];
  dependentsOf = (code: string): readonly string[] => this.#dependents.get(code) ?? [];
  ancestorsOf = (code: string): Set<string> => walk([code], this.prereqsOf);
  descendantsOf = (code: string): Set<string> => walk([code], this.dependentsOf);

  readonly #chain = new Map<string, number>();
  /** Quantas disciplinas em sequência ainda vêm depois desta (0 = nenhuma depende dela). */
  chainLengthOf = (code: string): number => {
    let n = this.#chain.get(code);
    if (n === undefined) {
      n = Math.max(0, ...this.dependentsOf(code).map((d) => 1 + this.chainLengthOf(d)));
      this.#chain.set(code, n);
    }
    return n;
  };
  /** Maior sequência de dependentes primeiro; empate: mais dependentes no total. */
  byChain = (a: string, b: string): number =>
    this.chainLengthOf(b) - this.chainLengthOf(a) || this.descendantsOf(b).size - this.descendantsOf(a).size;
  /** Ordem dentro do semestre em Próximas: Atividades de Extensão sempre na frente, optativas no fim e, no meio, a maior sequência. */
  byUpcoming = (a: string, b: string): number =>
    Number(this.#isExtension(b)) - Number(this.#isExtension(a)) ||
    Number(this.isOptional(a)) - Number(this.isOptional(b)) ||
    this.byChain(a, b);
  #isExtension = (code: string): boolean => this.nameOf(code).startsWith('Atividades de Extensão');
}
