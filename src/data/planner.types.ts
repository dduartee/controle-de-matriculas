// Tipos de dados do "Controle de Matrículas" — Engenharia de Controle e Automação (IFSC).
// Correspondem 1:1 a planner.schema.json (JSON Schema draft 2020-12).

export type Day = 'Seg' | 'Ter' | 'Qua' | 'Qui' | 'Sex';
export const DAYS: readonly Day[] = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'];

export type Turno = 'Matutino' | 'Vespertino';

/** Horário no formato 'HH:MM' (24 h). */
export type HHMM = `${number}${number}:${number}${number}`;

export type SlotId = 'M1' | 'M2' | 'M3' | 'M4' | 'V1' | 'V2' | 'V3' | 'V4';
/** Índice global da aula no dia (0..3 matutino, 4..7 vespertino). */
export type SlotIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
/** Índice da aula dentro do turno (inclusive). */
export type TurnoSlotIndex = 0 | 1 | 2 | 3;

export interface Slot {
  id: SlotId;
  turno: Turno;
  index: SlotIndex;
  start: HHMM;
  end: HHMM;
}

/** Horários fixos: 07:45–08:40, 08:40–09:35, 09:55–10:50, 10:50–11:45,
 *  13:30–14:25, 14:25–15:20, 15:40–16:35, 16:35–17:30. */
/** No SIGAA, V1 a V4 são T1 a T4 (tarde); a conversão fica em `sigaaCode`, em planner.ts. */
export const SLOTS: readonly Slot[] = [
  { id: 'M1', turno: 'Matutino', index: 0, start: '07:45', end: '08:40' },
  { id: 'M2', turno: 'Matutino', index: 1, start: '08:40', end: '09:35' },
  { id: 'M3', turno: 'Matutino', index: 2, start: '09:55', end: '10:50' },
  { id: 'M4', turno: 'Matutino', index: 3, start: '10:50', end: '11:45' },
  { id: 'V1', turno: 'Vespertino', index: 4, start: '13:30', end: '14:25' },
  { id: 'V2', turno: 'Vespertino', index: 5, start: '14:25', end: '15:20' },
  { id: 'V3', turno: 'Vespertino', index: 6, start: '15:40', end: '16:35' },
  { id: 'V4', turno: 'Vespertino', index: 7, start: '16:35', end: '17:30' },
];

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
}

export interface PlannerMeta {
  course: string;
  institution: string;
  semesterLabel: string;
  sources: string[];
  /** Data/hora ISO 8601 da geração. */
  generatedAt: string;
}

export interface PlannerData {
  meta: PlannerMeta;
  days: Day[];
  slots: Slot[];
  courses: Course[];
}

/** Status calculado de uma disciplina no app. */
export type CourseStatus = 'approved' | 'planned' | 'available' | 'locked';
