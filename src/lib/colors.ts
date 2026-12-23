// Cores do app, sem Chakra: a prévia do link (api/) também usa.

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

/** Sem vermelho nem vinho: vermelho é só para choque. */
const PALETTE = [
  '#1d4ed8',
  '#c2410c',
  '#7c3aed',
  '#047857',
  '#78350f',
  '#0e7490',
  '#a21caf',
  '#4d7c0f',
  '#b45309',
  '#4338ca',
];
/** Cor de cada semestre do curso, pela ordem dele no curso; usada no caminho. */
export const semColor = (sems: readonly number[], sem: number): string => PALETTE[sems.indexOf(sem) % PALETTE.length];
/** Cor de cada escolhida na grade, pela ordem de escolha; depois da paleta, gera outras para nenhuma se repetir. */
export const planColor = (planned: ReadonlySet<string>, code: string): string => {
  const i = [...planned].indexOf(code);
  return PALETTE[i] ?? `hsl(${Math.round(25 + ((i * 137.5) % 360) * 0.85)} 45% 32%)`;
};
