// Monta o site em dist/: um HTML por curso do catálogo, a página de escolha e os atalhos (/eca).
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { build } from 'vite';
import { CURSOS, PRIMEIRO } from '../src/campi/catalogo.ts';
import { esc } from '../src/lib/text.ts';
import { configOf } from '../vite.config.ts';

rmSync('dist', { recursive: true, force: true });
for (const curso of CURSOS) await build({ ...configOf(curso), configFile: false, logLevel: 'warn' });
cpSync('public', 'dist', { recursive: true });

const ARROW =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7" /></svg>';
const lists = [...new Set(CURSOS.map((c) => c.campus))].map((campus) => {
  const items = CURSOS.filter((c) => c.campus === campus).map(
    (c) => `        <li><a href="/${c.path}"><b>${esc(c.name)}</b>${ARROW}</a></li>`,
  );
  return `      <h2>IFSC ${esc(campus.name)}</h2>\n      <ul>\n${items.join('\n')}\n      </ul>`;
});
const texts: Record<string, string> = { cursos: lists.join('\n'), primeiro: PRIMEIRO.path };
writeFileSync(
  'dist/index.html',
  readFileSync('scripts/inicio.html', 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k: string) => texts[k]),
);

for (const { shortcut, path } of CURSOS) {
  if (!shortcut) continue;
  mkdirSync(`dist/${shortcut}`, { recursive: true });
  // Pelo navegador, para levar junto as escolhidas de um link (?e= ou #e=).
  writeFileSync(
    `dist/${shortcut}/index.html`,
    `<!doctype html><meta charset="utf-8"><title>Controle de Matrículas</title><script>location.replace('/${path}' + location.search + location.hash)</script><a href="/${path}">Abrir</a>\n`,
  );
}
console.log(`dist/: ${CURSOS.map((c) => c.path).join(', ')}`);
