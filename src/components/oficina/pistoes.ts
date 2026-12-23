import { sCurve } from '../../lib/arm.ts';
import { C } from '../../lib/colors.ts';
import { at, block, box, circle, clamp, COLORS, ease, TAU, week, type Cena } from './desenho.ts';

/** Medidas em 48 × 48: eixo da manivela, raio dela, biela e altura do pistão acima do pino. */
const [AXLE_X, AXLE_Y, CRANK, ROD, CROWN, DISC] = [24, 36.5, 5, 19, 9.5, 8.5];
const [BUILD, SECONDS, FADE] = [5, 7, 0.6];
/** Blocos de cada dia, e a vez de cada pistão: ordem 1-2-4-5-3, a dos motores de cinco cilindros. */
const COUNTS = [2, 2, 3, 1, 2];
const OFFSETS = [0, 1, 4, 2, 3].map((turn) => TAU - (turn * TAU) / 5);

/** Altura do pino do pistão: a biela tem comprimento fixo e ele só anda na vertical. */
const pinY = (angle: number) => AXLE_Y - CRANK * Math.cos(angle) - Math.sqrt(ROD ** 2 - (CRANK * Math.sin(angle)) ** 2);

function engine(angle: number): string {
  const y = pinY(angle),
    crankX = AXLE_X + CRANK * Math.sin(angle),
    crankY = AXLE_Y - CRANK * Math.cos(angle);
  const tilt = (-Math.atan2(crankX - AXLE_X, crankY - y) * 360) / TAU;
  return `${circle(AXLE_X, AXLE_Y, DISC + 1.8, 'fill="#fff"')}${circle(AXLE_X, AXLE_Y, DISC)}
    ${at(AXLE_X, y, `${box(-10.5, -CROWN, 21, 12.5, 2)}${box(-12, -6.9, 24, 1.9, 0, 'fill="#fff"')}`)}
    ${at(AXLE_X, y, `<path d="M-3 0A3 3 0 0 1 3 0L3.8 ${ROD}A3.8 3.8 0 0 1-3.8 ${ROD}Z" stroke="#fff" stroke-width="3" paint-order="stroke"/>${circle(0, 0, 1.4, 'fill="#fff"')}${circle(0, ROD, 1.8, 'fill="#fff"')}`, { turn: tilt })}`;
}

/** Um pistão por dia: cada subida ergue um bloco, que empurra os de cima uma casa. */
export const pistoes: Cena = {
  label: 'Desenho de cinco pistões montando os horários da semana',
  seconds: SECONDS,
  still: SECONDS - FADE,
  draw(width) {
    const gap = width > 480 ? 8 : 5,
      dayW = (width - gap * 4) / 5,
      k = Math.min(3, dayW / 21.6);
    const slot = 2 * CRANK * k,
      top = 24,
      bottom = top + 3 * slot + 2,
      y0 = bottom - (pinY(0) - CROWN) * k;
    const blocks = OFFSETS.flatMap((offset, day) => {
      const first = Math.ceil((offset - Math.PI + 0.9) / TAU);
      return Array.from({ length: COUNTS[day] }, (_, n) => ({
        day,
        loaded: Math.PI + (first + n) * TAU,
        color: COLORS[(day + n * 2) % 5],
      })).reverse();
    });
    return {
      height: y0 + 45.6 * k,
      back:
        week(
          0,
          dayW,
          gap,
          [0, 1, 2].map((s) => top + s * slot),
          slot,
        ) + box(0, y0 + 38 * k, width, 7.2 * k, 1.5 * k, `fill="${C.teal}"`),
      frame(t) {
        const turned = 3 * TAU * sCurve(t / BUILD, 0.12),
          leaving = ease(t, SECONDS - FADE, SECONDS - 0.1);
        const above = COUNTS.map(() => Infinity);
        const lifted = blocks.map(({ day, loaded, color }) => {
          const angle = turned + OFFSETS[day];
          // Sobe apoiado no pistão até o ponto morto superior; daí em diante a coluna o segura.
          const floor = Math.min(angle < loaded + Math.PI ? y0 + (pinY(angle) - CROWN) * k : bottom, above[day]);
          if (angle >= loaded) above[day] = floor - slot;
          return block(
            { x: day * (dayW + gap) + 2, y: floor - slot + 3, w: dayW - 4, h: slot - 4 },
            color,
            clamp((angle - loaded + 0.9) / 0.9) * (1 - leaving),
          );
        });
        const engines = OFFSETS.map((offset, day) =>
          at(day * (dayW + gap) + dayW / 2 - AXLE_X * k, y0, engine(turned + offset), {
            scale: k,
            attrs: `fill="${C.teal}"`,
          }),
        );
        return lifted.join('') + engines.join('');
      },
    };
  },
};
