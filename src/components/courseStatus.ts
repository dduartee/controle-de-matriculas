import { curso, plan } from '../atual.ts';
import type { State } from '../lib/planejador.ts';
import type { Tone } from '../theme.ts';

export interface CourseStatus {
  label: string;
  tone: Tone;
}

/** Etiqueta única de situação: vermelho só para choque, âmbar só para escolhida bloqueada. */
export function courseStatus(state: State, code: string): CourseStatus {
  if (state.approved.has(code)) return { label: 'aprovada', tone: 'teal' };
  const chosen = state.planned.has(code);
  const missing = plan.missingOf(state, code);
  const clash = plan.clashesOf(state, code).length > 0;
  const parts = [
    chosen ? 'escolhida' : plan.statusOf(state, code) === 'available' && 'liberada',
    missing.length > 0 &&
      (plan.isWaived(state, code)
        ? 'vai pedir quebra'
        : `${missing.length === 1 ? 'pré-requisito' : 'pré-requisitos'}: ${curso.namesOf(missing, 1)}`),
    clash && 'choque',
  ].filter(Boolean);
  const tone: Tone = clash ? 'red' : chosen ? (missing.length ? 'amber' : 'purple') : missing.length ? 'gray' : 'green';
  return { label: parts.join(' · '), tone };
}
