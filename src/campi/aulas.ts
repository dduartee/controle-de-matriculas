import type { CampusSlot } from './types.ts';

/** Aulas de 55 minutos, quatro por turno, com intervalo no meio. Chapecó e Xanxerê usam as mesmas; um câmpus diferente declara as suas. */
export const AULAS_IFSC: readonly CampusSlot[] = [
  { id: 'M1', turno: 'Matutino', start: '07:45', end: '08:40' },
  { id: 'M2', turno: 'Matutino', start: '08:40', end: '09:35' },
  { id: 'M3', turno: 'Matutino', start: '09:55', end: '10:50' },
  { id: 'M4', turno: 'Matutino', start: '10:50', end: '11:45' },
  { id: 'V1', turno: 'Vespertino', start: '13:30', end: '14:25' },
  { id: 'V2', turno: 'Vespertino', start: '14:25', end: '15:20' },
  { id: 'V3', turno: 'Vespertino', start: '15:40', end: '16:35' },
  { id: 'V4', turno: 'Vespertino', start: '16:35', end: '17:30' },
  { id: 'N1', turno: 'Noturno', start: '18:30', end: '19:25' },
  { id: 'N2', turno: 'Noturno', start: '19:25', end: '20:20' },
  { id: 'N3', turno: 'Noturno', start: '20:40', end: '21:35' },
  { id: 'N4', turno: 'Noturno', start: '21:35', end: '22:30' },
];
