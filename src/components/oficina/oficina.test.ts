import { expect, test } from 'vitest';
import { pistoes } from './pistoes.ts';
import { solda } from './solda.ts';
import { torno } from './torno.ts';

test('as máquinas do Início desenham todo o laço, em celular e computador', () => {
  for (const cena of [pistoes, torno, solda]) {
    for (const width of [296, 360, 620]) {
      const { height, back, frame } = cena.draw(width);
      expect(height, `${cena.label}: altura ${height} em ${width}`).toBeGreaterThan(200);
      expect(height, `${cena.label}: altura ${height} em ${width}`).toBeLessThan(320);
      for (let i = 0; i <= 200; i++)
        expect(back + frame((i / 200) * cena.seconds), `${cena.label} em ${width}, ${i / 2}%`).not.toMatch(
          /NaN|undefined|Infinity/,
        );
      expect(cena.still).toBeGreaterThan(0);
      expect(cena.still).toBeLessThan(cena.seconds);
    }
  }
});
