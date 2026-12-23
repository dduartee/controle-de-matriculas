// Tipos de dados do "Controle de Matrículas" (IFSC).
// Correspondem a schema.json (JSON Schema draft 2020-12).

export type Day = 'Seg' | 'Ter' | 'Qua' | 'Qui' | 'Sex';
export const DAYS: readonly Day[] = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'];

export type Turno = 'Matutino' | 'Vespertino' | 'Noturno';

/** Horário no formato 'HH:MM' (24 h). */
export type HHMM = `${number}${number}:${number}${number}`;

/** Aula do câmpus: letra do turno e número dentro dele. */
export type SlotId = 'M1' | 'M2' | 'M3' | 'M4' | 'V1' | 'V2' | 'V3' | 'V4' | 'N1' | 'N2' | 'N3' | 'N4';
/** Índice da aula dentro do turno (inclusive). */
export type TurnoSlotIndex = 0 | 1 | 2 | 3;

export interface CampusSlot {
  id: SlotId;
  turno: Turno;
  start: HHMM;
  end: HHMM;
}

/** Aula de um curso, com a posição dela no dia entre os turnos do curso. */
export interface Slot extends CampusSlot {
  index: number;
}

export type Turma = 'Regular' | 'CT' | 'ISOL. VESP';

export type NoteKind = 'ate' | 'apartir';

/** Observação de vigência do horário ("até dd/mm" / "a partir de dd/mm"). */
export interface ScheduleNote {
  kind: NoteKind;
  label: string;
  date: string;
}

export interface ScheduleEntry {
  day: Day;
  /** Primeira aula do bloco dentro do turno (0..3, inclusive). */
  s0: TurnoSlotIndex;
  /** Última aula do bloco dentro do turno (0..3, inclusive). */
  s1: TurnoSlotIndex;
  start: HHMM;
  end: HHMM;
  turno: Turno;
  room: string;
  teacher: string;
  turma: Turma;
  note: ScheduleNote | null;
  /** Página do PDF de horários de onde a entrada foi extraída. */
  sourcePage: number;
}

export type Semester = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface Course {
  /** Código curto do mapa (ex.: 'CA1', 'CAN', 'TC2', 'RED'). */
  code: string;
  name: string;
  semester: Semester;
  /** Códigos de Course que devem estar aprovados antes (setas sólidas). */
  prerequisites: string[];
  /** Códigos de Course cursados antes ou junto (setas pontilhadas). */
  corequisites: string[];
  /** Exigência de período do mapa ("6º SEM", "7º SEM"); null se não houver. */
  minSemester: Semester | null;
  /** Vazio se a disciplina não tiver horário em 2027/1. */
  schedule: ScheduleEntry[];
  hasSchedule: boolean;
  /** Optativa: não conta para completar o semestre. */
  optional?: boolean;
}

/** Disciplinas e horários de um curso num período letivo: o dados.json de cada curso. */
export interface CursoDados {
  semesterLabel: string;
  sources: string[];
  /** Data/hora ISO 8601 da geração. */
  generatedAt: string;
  courses: Course[];
}
