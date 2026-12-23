import { C } from '../../lib/colors.ts';
import { at, block, clamp, ease, f, mix, span, TAU, week, type Cena } from './desenho.ts';

const SECONDS = 10,
  HOT = '#F6922E',
  BROWN = '#78350f';
/** Tempo de cada bloco: a tocha chega até 0,6 s, solda de 0,72 a 1,28 s e apaga. */
const STEP = 1.5;
const FIXED = [
  { day: 0, from: 0, to: 1, color: C.blue },
  { day: 1, from: 2, to: 3, color: C.purple },
  { day: 3, from: 0, to: 0, color: BROWN },
];
/** De sexta a segunda: assim a tocha segue sempre empurrando, sem cruzar a semana às pressas. */
const WELDED = [
  { day: 4, from: 0, to: 1, color: BROWN },
  { day: 3, from: 1, to: 3, color: C.green },
  { day: 2, from: 1, to: 2, color: C.blue },
  { day: 1, from: 0, to: 1, color: C.amber },
  { day: 0, from: 2, to: 3, color: C.purple },
];

/** Tocha MIG/MAG em medidas da logo, com a origem no ponto de solda; `CABLE` é onde sai o cabo. */
const [TILT, CABLE] = [25, { x: 19.5, y: -43.2 }];
const TORCH =
  '<path d="M-1.300-13V-5h2.600v-8z"/><rect x="-5.500" y="-24" width="11" height="14" rx="1.500"/><path d="M-2.700-23V-25.500A10.700 10.700 0 0 1 1.900-34.300L6-38 9.500-33.700 5.200-30.200A5.300 5.300 0 0 0 2.700-25.500V-23z"/><g transform="translate(3.500 -32) rotate(-35)"><rect x="4" y="-5.200" width="16.500" height="10.400" rx="2.200"/><path d="M8 4.500h8.500l-2.200 5.500h-4z"/></g>';
const turned = (x: number, y: number) => {
  const a = (TILT * TAU) / 360;
  return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) };
};
const WIRE = turned(0, -5);

/** A tocha vai de dia em dia e prende cada bloco com um cordão curto. */
export const solda: Cena = {
  label: 'Desenho de uma tocha de solda montando os horários da semana',
  seconds: SECONDS,
  still: 9.2,
  draw(width) {
    const large = width >= 560,
      slot = large ? 52 : 44,
      gap = large ? 6 : 4,
      top = large ? 26 : 22,
      side = large ? 150 : 84,
      k = large ? 2.2 : 1.5,
      bead = large ? 40 : 26;
    const dayW = (width - side - 4 * gap) / 5,
      slots = [0, 1, 2, 3].map((s) => top + s * slot + (s > 1 ? (large ? 14 : 10) : 0)),
      bottom = slots[3] + slot,
      height = bottom + 12;
    const cell = ({ day, from, to }: { day: number; from: number; to: number }) => ({
      x: day * (dayW + gap) + 2,
      y: slots[from] + 2,
      w: dayW - 4,
      h: slots[to] - slots[from] + slot - 4,
    });
    const cells = WELDED.map(cell),
      rest = { x: width - side + (large ? 34 : 4), y: bottom - 34 };
    /** Ponto do cordão `i`: 0 onde começa, 1 onde termina. */
    const seam = (i: number, u: number) => ({
      x: cells[i].x + cells[i].w / 2 + bead * (0.5 - u),
      y: cells[i].y + cells[i].h,
    });
    const scales = large ? 5 : 4,
      pitch = bead / scales,
      r = pitch * 0.78;
    return {
      height,
      back: week(0, dayW, gap, slots, slot) + FIXED.map((b) => block(cell(b), b.color)).join(''),
      frame(t) {
        const i = Math.min(WELDED.length, Math.floor(t / STEP)),
          u = t - i * STEP,
          welding = i < WELDED.length;
        const from = i ? seam(i - 1, 1) : rest,
          to = welding ? seam(i, 0) : rest,
          go = ease(u, 0.04, welding ? 0.6 : 1.5);
        const tip =
          welding && u >= 0.6
            ? seam(i, span(u, 0.72, 1.28))
            : { x: mix(from.x, to.x, go), y: mix(from.y, to.y, go) - 16 * Math.sin(Math.PI * go) };
        const kept = 1 - ease(t, 9.35, 9.95);
        let blocks = '',
          beads = '';
        WELDED.forEach((b, n) => {
          const v = t - n * STEP,
            arrived = ease(v, 0, 0.6);
          blocks += block({ ...cells[n], y: cells[n].y - 26 * (1 - arrived) }, b.color, Math.min(arrived, kept));
          for (let j = 0; j < scales; j++) {
            const born = 0.72 + (0.56 * (j + 0.5)) / scales,
              grown = ease(v, born, born + 0.16);
            if (!grown) continue;
            const p = seam(n, (j + 0.5) / scales),
              shape = `cx="${f(p.x)}" cy="${f(p.y)}" rx="${f(r * grown)}" ry="${f(r * 0.8 * grown)}"`;
            beads += `<ellipse ${shape} fill="#4A5F66" stroke="#fff" stroke-width="1.2"/><ellipse ${shape} fill="${HOT}" fill-opacity="${f(1 - ease(v, born + 0.3, born + 1.5))}"/>`;
          }
        });
        // O brilho só acende e apaga uma vez por bloco, devagar: nada de clarão piscando.
        const lit = welding ? ease(u, 0.6, 0.72) * (1 - ease(u, 1.28, 1.42)) : 0,
          h = 5 * k,
          wx = tip.x + WIRE.x * k,
          wy = tip.y + WIRE.y * k;
        const arc = `<g fill="${HOT}" opacity="${f(lit)}"><circle cx="${f(tip.x)}" cy="${f(tip.y - 2)}" r="${f(11 * k)}" fill-opacity=".1"/><circle cx="${f(tip.x)}" cy="${f(tip.y - 2)}" r="${f(7 * k)}" fill-opacity=".16"/><path d="M${f(wx - 1.2 * k)} ${f(wy)}h${f(2.4 * k)}Q${f(tip.x + h * 0.3)} ${f(tip.y - h * 0.35)} ${f(tip.x + h)} ${f(tip.y)}H${f(tip.x - h)}Q${f(tip.x - h * 0.3)} ${f(tip.y - h * 0.35)} ${f(wx - 1.2 * k)} ${f(wy)}z"/></g>`;
        const out = turned(CABLE.x, CABLE.y),
          cx = tip.x + out.x * k,
          cy = tip.y + out.y * k,
          wall = width - 8,
          reach = clamp(0.7 * (wall - cx), 0, 14 * k);
        const cable = `d="M${f(cx)} ${f(cy)}C${f(cx + reach)} ${f(cy - 0.17 * reach)} ${wall} ${f(bottom - 110)} ${wall} ${height}" fill="none"`;
        return (
          `${blocks}<g opacity="${f(kept)}">${beads}</g>${arc}<path ${cable} stroke="#fff" stroke-width="${f(4.8 * k)}"/><path ${cable} stroke="${C.teal}" stroke-width="${f(3.3 * k)}"/>` +
          at(tip.x, tip.y, TORCH, {
            turn: TILT,
            scale: k,
            attrs: `fill="${C.teal}" stroke="#fff" stroke-width="${f(1.6 / k)}" stroke-linejoin="round" paint-order="stroke"`,
          })
        );
      },
    };
  },
};
