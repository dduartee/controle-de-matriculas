import { createSystem, defaultConfig } from '@chakra-ui/react';
import { SEMS } from './lib/planner.ts';

export const C = {
  page: '#F7FAFC',
  dark: '#1A202C',
  body: '#2D3748',
  muted: '#5A677A',
  border: '#E2E8F0',
  subtle: '#EDF2F7',
  line: '#B8C2CF',
  teal: '#2C7A7B',
  tealSoft: '#E6FFFA',
  purple: '#805AD5',
  purpleSoft: '#FAF5FF',
  red: '#C53030',
  redSoft: '#FFF5F5',
  amber: '#C05621',
  amberSoft: '#FFFAF0',
  blue: '#2B6CB0',
  green: '#2F855A',
} as const;

/** Alturas no computador do cabeçalho e do caminho das etapas, que fica preso no topo; a gaveta desconta delas. */
export const HEADER_H = 57;
export const STEPS_H = 61;

export const SHADOW = '0 1px 3px #0000001A, 0 1px 2px #0000000F';
export const FOCUS = { outline: `2px solid ${C.teal}`, outlineOffset: '2px' };

export const TONES = {
  red: { bg: '#FED7D7', color: '#822727' },
  amber: { bg: '#FEEBC8', color: '#7B341E' },
  purple: { bg: '#E9D8FD', color: '#44337A' },
  green: { bg: '#C6F6D5', color: '#22543D' },
  gray: { bg: '#EDF2F7', color: '#2D3748' },
  teal: { bg: '#E6FFFA', color: '#234E52' },
} as const;
export type Tone = keyof typeof TONES;

/** Sem vermelho nem vinho: vermelho é só para choque. */
const PALETTE = ['#1d4ed8', '#c2410c', '#7c3aed', '#047857', '#78350f', '#0e7490', '#a21caf', '#4d7c0f', '#b45309', '#4338ca'];
/** Cor de cada semestre do curso, usada no caminho. */
export const semColor = (sem: number): string => PALETTE[SEMS.indexOf(sem) % PALETTE.length];
/** Cor de cada escolhida na grade, pela ordem de escolha; depois da paleta, gera outras para nenhuma se repetir. */
export const planColor = (planned: ReadonlySet<string>, code: string): string => {
  const i = [...planned].indexOf(code);
  return PALETTE[i] ?? `hsl(${Math.round(25 + ((i * 137.5) % 360) * 0.85)} 45% 32%)`;
};

export const system = createSystem(defaultConfig, {
  theme: { tokens: { fonts: { body: { value: "'Inter', system-ui, sans-serif" }, heading: { value: "'Inter', system-ui, sans-serif" } } } },
  globalCss: {
    body: { bg: C.page, color: C.body, fontSize: '14px', lineHeight: '1.35' },
    '*': { '@media (prefers-reduced-motion: reduce)': { transition: 'none !important', animation: 'none !important' } },
  },
});
