import type { Rect } from '../../lib/arm.ts';
import { C } from '../../lib/colors.ts';
import { at, block, box, clamp, COLORS, DEEP, ease, EDGE, f, mix, span, TAU, week, type Cena } from './desenho.ts';

const SECONDS = 10,
  STEEL = '#A9BCC4';
/** Primeira e última faixa do bloco de cada dia. */
const SPOTS = [
  [0, 1],
  [2, 3],
  [1, 2],
  [0, 0],
  [2, 3],
];
/** Raio da barra antes e depois do passe. */
const [RAW, TURNED] = [6.5, 4.3];
/** Começo e fim do passe, em fração do laço. */
const [CUT_START, CUT_END] = [0.03, 0.645];
const CHIP = 34;

/** Cavaco: sai reto da ponta da ferramenta e enrola, mais fechado perto da ponta livre, que se formou primeiro. */
function chip(length: number): string {
  if (length < 0.3) return '';
  const steps = Math.max(2, Math.ceil(length / 0.7)),
    h = length / steps;
  let x = 0,
    y = 0,
    heading = -1.4,
    d = 'M0 0';
  for (let i = 0; i < steps; i++) {
    const s = (i + 0.5) * h;
    if (s > 8.5) heading += h / Math.sqrt(1.5 ** 2 + ((length - s) * 4.4) / Math.PI);
    x += Math.cos(heading) * h;
    y += Math.sin(heading) * h;
    d += `L${f(x)} ${f(y)}`;
  }
  return d;
}
const curl = (length: number, color: string) =>
  `<path d="${chip(length)}" fill="none" stroke="${color}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`;

/** Giro da placa: acelera, corta em velocidade constante e freia. */
function turns(t: number): number {
  const [a, b, c, d] = [0, 0.03, 0.655, 0.72],
    x = clamp(t, a, d),
    total = (b - a) / 2 + (c - b) + (d - c) / 2;
  return (
    (9 * (x < b ? (x - a) ** 2 / (2 * (b - a)) : x < c ? (b - a) / 2 + x - b : total - (d - x) ** 2 / (2 * (d - c)))) /
    total
  );
}

/** O cavaco solto cai no dia e se abre em bloco. */
function unroll(u: number, x0: number, y0: number, cell: Rect, k: number, color: string, opacity: number): string {
  if (u <= 0) return '';
  if (u >= 1) return block(cell, color, opacity);
  const fall = span(u, 0, 0.72),
    side = ease(fall),
    x = mix(x0, cell.x + cell.w / 2, side),
    y = mix(y0, cell.y + cell.h / 2, fall ** 2),
    open = ease(u, 0.62, 1);
  const from = { x: x - 3, y: y - 3, w: 6, h: 6 };
  return (
    at(x, y, `<g transform="translate(-5.5 9)">${curl(CHIP, color)}</g>`, {
      turn: -200 * side,
      scale: k * mix(1, 0.75, side),
      attrs: `opacity="${f(1 - ease(u, 0.68, 0.86))}"`,
    }) +
    (open
      ? block(
          {
            x: mix(from.x, cell.x, open),
            y: mix(from.y, cell.y, open),
            w: mix(6, cell.w, open),
            h: mix(6, cell.h, open),
          },
          color,
          ease(u, 0.62, 0.8),
          ease(u, 0.8, 1),
        )
      : '')
  );
}

/** Um passe ao longo do eixo, de sexta a segunda: cada trecho torneado solta o cavaco do seu dia. */
export const torno: Cena = {
  label: 'Desenho de um torno mecânico montando os horários da semana com os cavacos',
  seconds: SECONDS,
  still: 0.77 * SECONDS,
  draw(width) {
    const large = width > 480,
      k = large ? 3.1 : 2,
      slot = large ? 38 : 32,
      gap = large ? 6 : 4;
    const axis = 17 * k,
      bed = 31 * k,
      left = 25 * k + 4,
      dayW = (width - left - 12 * k - 4 - gap * 4) / 5,
      top = bed + 7 * k + 25;
    const slots = [0, 1, 2, 3].map((s) => top + s * slot + (s > 1 ? 8 : 0)),
      height = slots[3] + slot + 8;
    const cells = SPOTS.map(([from, to], d) => ({
      x: left + d * (dayW + gap) + 2,
      y: slots[from] + 2,
      w: dayW - 4,
      h: slots[to] - slots[from] + slot - 4,
    }));
    const barX = 19 * k,
      tail = width - 14 * k,
      end = 24 * k;
    const body = `fill="${C.teal}" ${EDGE}`,
      steel = `fill="${STEEL}"`;
    return {
      height,
      back:
        week(left, dayW, gap, slots, slot) +
        box(3 * k, axis - 14 * k, 11 * k, height - axis + 13 * k, 5, body) +
        box(width - 9 * k, bed, 7 * k, height - bed - 1, 4, body) +
        box(0, height - 7, 17 * k, 6, 3, `fill="${DEEP}"`) +
        box(width - 11 * k, height - 7, 11 * k, 6, 3, `fill="${DEEP}"`),
      frame(seconds) {
        const t = seconds / SECONDS,
          cutAt = mix(tail, end, span(t, CUT_START, CUT_END)),
          tool = mix(cutAt, tail, ease(t, 0.79, 0.9));
        const open = 1.2 * (ease(t, 0.75, 0.78) - ease(t, 0.95, 0.98)),
          back = 3 * k * (ease(t, 0.75, 0.78) - ease(t, 0.95, 0.98));
        // Com a placa aberta, a peça pronta sai e entra outra em bruto.
        const fresh = t > 0.86,
          away = fresh ? 1 - ease(t, 0.87, 0.95) : ease(t, 0.78, 0.85);
        const bar = at(
          0,
          -away * 24 * k,
          fresh
            ? box(barX, axis - RAW * k, tail - barX, 2 * RAW * k, 0, steel)
            : box(barX, axis - RAW * k, cutAt - barX, 2 * RAW * k, 0, steel) +
                box(cutAt - 0.2, axis - TURNED * k, tail - cutAt + 0.2, 2 * TURNED * k, 0, steel),
          { attrs: `opacity="${f(1 - away)}"` },
        );
        /** Castanhas de perfil: as da frente cobrem a barra, a de trás fica atrás dela. */
        const jaws = (front: boolean) =>
          [0, 1, 2]
            .map((i) => {
              const a = (turns(t) + i / 3) * TAU,
                half = 2.8 * Math.abs(Math.cos(a)),
                near = (RAW + open) * Math.sin(a),
                far = (11.5 + open) * Math.sin(a),
                y = Math.min(near, far) - half;
              return Math.cos(a) > 0 === front
                ? box(barX - 1, axis + y * k, 4 * k, (Math.max(near, far) + half - y) * k, 1, `fill="${DEEP}" ${EDGE}`)
                : '';
            })
            .join('');
        let growing = '',
          loose = '';
        cells.forEach((cell, day) => {
          const turn = 4 - day,
            from = mix(CUT_START, CUT_END, turn / 5),
            to = mix(CUT_START, CUT_END, (turn + 1) / 5),
            grown = span(t, from, to);
          if (grown > 0 && grown < 1)
            growing = at(tool + 0.8 * k, axis - 0.8 * k, curl(CHIP * grown, COLORS[day]), { scale: k });
          loose += unroll(
            span(t, to, to + 0.12),
            mix(tail, end, (turn + 1) / 5) + 6.3 * k,
            axis - 9.8 * k,
            cell,
            k,
            COLORS[day],
            1 - ease(t, 0.93, 0.975),
          );
        });
        const center = `<path d="M${f(tail - 1.5 * k)} ${f(axis)}l${f(5.5 * k)} ${f(-3.2 * k)}v${f(6.4 * k)}z" fill="${DEEP}" ${EDGE}/>`;
        return (
          jaws(false) +
          bar +
          jaws(true) +
          box(15 * k, axis - 13 * k, 4 * k, 26 * k, 3, body) +
          at(back, 0, center + box(tail + 4 * k, axis - 7 * k, 8 * k, bed - axis + 8 * k, 4, body)) +
          loose +
          box(3 * k, bed, width - 5 * k, 5.5 * k, 3, body) +
          at(
            tool,
            axis,
            `<path d="M0 0h9v14.5h4V20H-2v-5.500h5V4.500z" fill="${DEEP}" stroke="#fff" stroke-width=".6" paint-order="stroke"/>`,
            { scale: k },
          ) +
          growing
        );
      },
    };
  },
};
