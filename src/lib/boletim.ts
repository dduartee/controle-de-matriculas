// Boletim Individual do SIGAA/IFSC → disciplinas da matriz.
import type { Curso } from '../campi/curso.ts';
import { fold, type BoletimEntry } from './planejador.ts';

export interface Boletim {
  /** Primeiro nome do estudante, só para a saudação; vazio se não achar. */
  name: string;
  /** Códigos da matriz com ao menos um resultado de aprovação. */
  approved: string[];
  /** Matriculadas ainda sem resultado. */
  enrolled: string[];
  /** Aprovadas ou matriculadas que não existem na matriz (ex.: optativas). */
  unknown: string[];
  /** Período letivo da aprovação ou da matrícula de cada disciplina. */
  entries: Map<string, BoletimEntry>;
}

const PASSED =
  'APROVAD[OA]|APROVEITAD[OA]|APROVEITAMENTO|DISPENSAD[OA]|CUMPRIU|TRANSFERID[OA]|INCORPORAD[OA]|VALIDAD[OA]';
const ONGOING = 'MATRICULAD[OA]|CURSANDO';
const OTHER = 'REPROVAD[OA]|REP|TRANCAD[OA]|CANCELAD[OA]|DESISTENTE|EXCLUID[OA]|INDEFERID[OA]';
const CODE = /(?<![A-Z0-9])[A-Z]{2}[A-Z0-9]\d{6}(?!\d)/g;
/** Título de cada bloco do boletim ("2026.2"); a barra antes excluiria datas como 01/12/2026. */
const TERM = /(?<![\d./])(20\d\d) ?[./] ?([12])(?!\d)/g;
const ROW = new RegExp(
  `^(.*?)\\s*(?:(?:-+|\\d{1,2}[.,]\\d+)\\s*)?(?:\\d+\\s*)?(?<![A-Z])(?:(${PASSED})|(${ONGOING})|(?:${OTHER}))(?![A-Z])`,
);

/** O SIGAA abrevia os códigos de outro jeito (ES1028003 = ESP), então o casamento é pelo nome. */
const key = (name: string) => fold(name).replace(/[^a-z0-9]/g, '');

/** "Aluno(a): JOÃO DA SILVA - 2030…" → "João". Sobrenome e matrícula são descartados aqui. */
const STUDENT = /Aluno\s*\(a\)\s*:\s*(\p{L}[\p{L}'’-]+)[\p{L}\s.'’-]*-\s*\d/iu;
const firstName = (text: string) =>
  (STUDENT.exec(text.normalize('NFC'))?.[1] ?? '')
    .toLocaleLowerCase('pt-BR')
    .replace(/(^|[-'’])\p{L}/gu, (s) => s.toLocaleUpperCase('pt-BR'));

/** Adaptador do Boletim Individual do SIGAA, igual em todos os câmpus, para as disciplinas de um curso. */
export class BoletimSigaa {
  readonly #curso: Curso;
  readonly #byName: ReadonlyMap<string, string>;

  constructor(curso: Curso) {
    this.#curso = curso;
    this.#byName = new Map(
      [...curso.courses.map((c) => [c.name, c.code]), ...Object.entries(curso.aliases)].map(([name, code]) => [
        key(name),
        code,
      ]),
    );
  }

  /** Lê o texto extraído do PDF; o espaçamento não importa. */
  parse(text: string): Boletim {
    const flat = text.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().replace(/\s+/g, ' ');
    const codes = [...flat.matchAll(CODE)];
    const terms = [...flat.matchAll(TERM)].map((m) => ({ at: m.index, term: `${m[1]}.${m[2]}` }));
    const termOf = new Map<string, string>();
    const approved = new Set<string>();
    const enrolled = new Set<string>();
    const unknown = new Set<string>();
    codes.forEach((m, i) => {
      const row = ROW.exec(flat.slice(m.index + m[0].length, codes[i + 1]?.index).trim());
      if (!row || !(row[2] || row[3])) return;
      const code = this.#byName.get(key(row[1]));
      if (!code) return void unknown.add(row[1]);
      const set = row[2] ? approved : enrolled;
      set.add(code);
      // O período da aprovação vale mais que o de uma matrícula posterior.
      if (row[2] || !approved.has(code)) termOf.set(code, terms.filter((t) => t.at < m.index).at(-1)?.term ?? '');
    });
    const inOrder = (set: Set<string>) => this.#curso.courses.filter((c) => set.has(c.code)).map((c) => c.code);
    const entries = new Map(
      inOrder(new Set(termOf.keys())).map((c) => [c, { term: termOf.get(c)!, ongoing: !approved.has(c) }]),
    );
    return {
      name: firstName(text),
      approved: inOrder(approved),
      enrolled: inOrder(enrolled).filter((c) => !approved.has(c)),
      unknown: [...unknown],
      entries,
    };
  }
}
