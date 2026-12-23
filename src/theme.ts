import { createSystem, defaultConfig } from '@chakra-ui/react';
import { C } from './lib/colors.ts';

export * from './lib/colors.ts';

/** Alturas no computador do cabeçalho e do caminho das etapas, que fica preso no topo; a gaveta desconta delas. */
export const HEADER_H = 57;
export const STEPS_H = 61;
/** Espaço que o caminho flutuante ocupa embaixo (64 de altura, 12 da borda e uma folga); quem gruda no rodapé da tela sobe isso. */
export const NAV_SPACE = { base: 'calc(82px + env(safe-area-inset-bottom))', lg: '0px' };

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

export const system = createSystem(defaultConfig, {
  theme: {
    tokens: {
      fonts: {
        body: { value: "'Inter', system-ui, sans-serif" },
        heading: { value: "'Inter', system-ui, sans-serif" },
      },
    },
  },
  globalCss: {
    body: { bg: C.page, color: C.body, fontSize: '14px', lineHeight: '1.35' },
    '*': { '@media (prefers-reduced-motion: reduce)': { transition: 'none !important', animation: 'none !important' } },
  },
});
