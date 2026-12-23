import assert from 'node:assert/strict';
import test from 'node:test';
import { pistoes } from './pistoes.ts';
import { solda } from './solda.ts';
import { torno } from './torno.ts';

test('as máquinas do Início desenham todo o laço, em celular e computador', () => {
  for (const cena of [pistoes, torno, solda]) {
    for (const width of [296, 360, 620]) {
      const { height, back, frame } = cena.draw(width);
      assert.ok(height > 200 && height < 320, `${cena.label}: altura ${height} em ${width}`);
      for (let i = 0; i <= 200; i++)
        assert.doesNotMatch(
          back + frame((i / 200) * cena.seconds),
          /NaN|undefined|Infinity/,
          `${cena.label} em ${width}, ${i / 2}%`,
        );
      assert.ok(cena.still > 0 && cena.still < cena.seconds);
    }
  }
});
