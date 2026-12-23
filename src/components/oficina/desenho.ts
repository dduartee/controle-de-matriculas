import { DAYS } from '../../campi/types.ts';
import type { Rect } from '../../lib/arm.ts';
import { C } from '../../lib/colors.ts';

/** Uma máquina montando a semana, em laço. Cada quadro depende só do tempo. */
export interface Cena {
  label: string;
  /** Duração do laço, em segundos. */
  seconds: number;
  /** Instante com a semana pronta, para quem desativa animações. */
  still: number;
  draw: (width: number) => { height: number; back: string; frame: (t: number) => string };
}

export const TAU = 2 * Math.PI;
export const DEEP = '#1D5556';
/** Contorno branco que separa peças da mesma cor, como no braço. */
export const EDGE = 'stroke="#fff" stroke-width="1.6" paint-order="stroke" stroke-linejoin="round"';
export const COLORS = [C.blue, C.purple, C.amber, C.green, '#78350f'];

export const f = (v: number) => String(+v.toFixed(2));
export const mix = (a: number, b: number, u: number) => a + (b - a) * u;
export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
/** Quanto de `a` a `b` já passou, de 0 a 1; `ease` arranca e freia. */
export const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const ease = (t: number, a = 0, b = 1) => {
  const u = span(t, a, b);
  return u * u * (3 - 2 * u);
};

export const box = (x: number, y: number, w: number, h: number, rx = 0, attrs = '') =>
  `<rect x="${f(x)}" y="${f(y)}" width="${f(Math.max(0, w))}" height="${f(Math.max(0, h))}" rx="${f(rx)}" ${attrs}/>`;
export const circle = (x: number, y: number, r: number, attrs = '') =>
  `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" ${attrs}/>`;
export const at = (x: number, y: number, content: string, { turn = 0, scale = 1, attrs = '' } = {}) =>
  `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(turn)}) scale(${f(scale)})" ${attrs}>${content}</g>`;

/** Os cinco dias vazios; `slots` é o topo de cada faixa de horário. */
export function week(x0: number, dayW: number, gap: number, slots: number[], slot: number): string {
  const top = slots[0],
    height = slots[slots.length - 1] + slot - top;
  return DAYS.map((day, d) => {
    const x = x0 + d * (dayW + gap);
    return `<text x="${f(x + dayW / 2)}" y="${top - 8}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${C.muted}">${day}</text>${box(x, top, dayW, height, 6, `fill="${C.page}"`)}${slots.map((y) => box(x, y, dayW, slot, 0, `fill="none" stroke="${C.border}"`)).join('')}`;
  }).join('');
}

/** Bloco de disciplina; `detail` vai de 0 (cor chapada) a 1 (como na semana do app). */
export function block({ x, y, w, h }: Rect, color: string, opacity = 1, detail = 1): string {
  if (opacity <= 0) return '';
  const line = Math.min(6, h * 0.16),
    pad = Math.min(10, w * 0.18),
    top = Math.min(9, h * 0.2);
  return at(
    x,
    y,
    `${box(0, 0, w, h, 6, 'fill="#fff"')}${box(0, 0, w, h, 6, `fill="${color}" fill-opacity="${f(mix(1, 0.16, detail))}"`)}<g fill="${color}" opacity="${f(detail)}">${box(0, 0, 3, h, 1.5)}${box(pad, top, (w - 2 * pad) * 0.9, line, 2)}${box(pad, top + line * 2, (w - 2 * pad) * 0.6, line, 2, 'fill-opacity=".35"')}</g>`,
    { attrs: `opacity="${f(opacity)}"` },
  );
}
