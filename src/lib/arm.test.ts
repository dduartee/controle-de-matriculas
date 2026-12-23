import { expect, test } from 'vitest';
import * as A from './arm.ts';

const blocks: A.SketchBlock[] = [
  { day: 0, from: 0, to: 1, color: '' },
  { day: 3, from: 0, to: 3, color: '' },
  { day: 4, from: 2, to: 3, color: '' },
];
const near = (a: number, b: number, msg: string) => expect(Math.abs(a - b), `${msg}: ${a} ≠ ${b}`).toBeLessThan(0.5);

for (const [width, large] of [
  [296, false],
  [360, false],
  [620, true],
] as const) {
  test(`com ${width} px, o braço alcança os blocos e respeita os limites`, () => {
    const l = A.armLayout(width, large, blocks);
    expect(A.allowed(l, A.solve(l, l.rest)), 'descanso é permitido').toBe(true);
    for (const b of blocks) {
      const c = A.center(l.cell(b, false)),
        pose = { base: l.baseFor(c.x), ...c };
      const { wrist } = A.points(l, A.solve(l, pose));
      near(wrist.x, c.x, 'alcança em x');
      near(wrist.y + l.gripLen, c.y, 'alcança em y');
      const seg = A.segment(l, l.rest, pose, false),
        end = seg.at(1),
        almost = seg.at(0.99999);
      near(l.rest.x + end.x, c.x, 'chega');
      near(almost.x, end.x, 'sem salto no fim');
      near(almost.y, end.y, 'sem salto no fim');
    }
    // Puxar demais para qualquer lado nunca passa do chão nem do limite das juntas.
    for (const joint of ['base', 'shoulder', 'elbow', 'wrist'] as const)
      for (const by of [-2000, 2000]) {
        const from = A.solve(l, l.rest),
          to = A.jog(l, from, joint, joint === 'base' ? by : by / 200);
        expect(A.allowed(l, to), `${joint} respeita os limites`).toBe(true);
      }
    const from = A.solve(l, l.rest);
    for (const by of [-10, 10]) {
      const to = A.jog(l, from, 'wrist', by);
      expect([to.base, to.upper, to.fore], 'punho move só a garra').toStrictEqual([from.base, from.upper, from.fore]);
    }
  });
}

test('a curva S só avança, de 0 a 1', () => {
  for (const ramp of [0.1, 0.3, 0.5]) {
    let last = 0;
    for (let t = 0; t <= 1.001; t += 0.01) {
      const s = A.sCurve(t, ramp);
      expect(s, 'curva S só avança').toBeGreaterThanOrEqual(last - 1e-9);
      expect(s, 'curva S só avança').toBeLessThanOrEqual(1 + 1e-9);
      last = s;
    }
    expect(A.sCurve(0, ramp)).toBe(0);
    expect(A.sCurve(1, ramp)).toBe(1);
  }
});
