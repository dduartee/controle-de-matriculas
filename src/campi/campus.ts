import type { CampusSlot } from './types.ts';

export interface CampusConfig {
  /** Pasta do câmpus no site. */
  id: string;
  name: string;
  /** Todas as aulas do dia, na ordem. */
  slots: readonly CampusSlot[];
  timetableUrl: string;
  calendarUrl: string;
  /** Sábados letivos de cada período ("2027/1"), como "15/5". */
  saturdays: Readonly<Record<string, readonly string[]>>;
  /** O que o câmpus diz das aulas nesses dias. */
  saturdaysNote: string;
}

/** O que vale para todos os cursos de um câmpus: horas das aulas e calendário. */
export class Campus {
  readonly id: string;
  readonly name: string;
  readonly slots: readonly CampusSlot[];
  readonly timetableUrl: string;
  readonly calendarUrl: string;
  readonly saturdaysNote: string;
  readonly #saturdays: CampusConfig['saturdays'];

  constructor(c: CampusConfig) {
    this.id = c.id;
    this.name = c.name;
    this.slots = c.slots;
    this.timetableUrl = c.timetableUrl;
    this.calendarUrl = c.calendarUrl;
    this.saturdaysNote = c.saturdaysNote;
    this.#saturdays = c.saturdays;
  }

  saturdaysIn(semester: string): readonly string[] {
    return this.#saturdays[semester] ?? [];
  }
}
