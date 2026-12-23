// Confere os domínios publicados, sem alterar nada: npm run conferir [câmpus/curso ...]
import { CURSOS, cursoEm } from '../src/campi/catalogo.ts';
import type { Curso } from '../src/campi/curso.ts';

const asked = process.argv.slice(2).map(
  (p) =>
    cursoEm(p) ??
    (() => {
      throw new Error(`Curso desconhecido: ${p}`);
    })(),
);
const get = (url: string) => fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(30_000) });

async function problemsOf(curso: Curso): Promise<string[]> {
  const out: string[] = [];
  const site = `https://${curso.host}`;
  const check = (ok: boolean, what: string) => void (ok || out.push(what));
  const goes = async (from: string, to: string) => {
    const r = await get(from);
    const found = r.headers.get('location');
    check(
      r.status === 307 && !!found && new URL(found, from).href === to,
      `${from} deveria levar a ${to}; deu ${r.status} ${found ?? ''}`,
    );
  };
  await goes(`${site}/`, `${site}/${curso.path}`);

  const page = await get(`${site}/${curso.path}`);
  check(
    page.ok && (await page.text()).includes(`content="${site}/${curso.path}"`),
    `/${curso.path} não é a página do curso (${page.status})`,
  );
  if (curso.shortcut) {
    const r = await get(`${site}/${curso.shortcut}`);
    check(r.ok && (await r.text()).includes(`'/${curso.path}'`), `atalho /${curso.shortcut} (${r.status})`);
  }

  // prévia do link, pela raiz e pela pasta
  const e = curso.courses
    .filter((c) => c.hasSchedule)
    .slice(0, 2)
    .map((c) => c.code)
    .join('.');
  for (const path of ['', curso.path]) {
    const r = await get(`${site}/${path}?e=${e}`);
    const html = r.ok ? await r.text() : '';
    const image = /og:image" content="([^"]*)/.exec(html)?.[1].replaceAll('&amp;', '&');
    check(
      html.includes(`content="${site}/${curso.path}?e=${e}"`) && !!image,
      `prévia de /${path}?e=${e} (${r.status})`,
    );
    if (image) {
      const i = await get(image);
      check(i.ok && !!i.headers.get('content-type')?.startsWith('image/'), `imagem da prévia (${i.status})`);
    }
  }

  // os outros cursos, abertos por este domínio, vão para o deles
  for (const other of CURSOS)
    if (other !== curso) {
      await goes(`${site}/${other.path}`, `https://${other.host}/`);
      await goes(`${site}/${other.path}?e=ABC.DEF`, `https://${other.host}/?e=ABC.DEF`);
    }
  return out;
}

for (const curso of asked.length ? asked : CURSOS) {
  const problems = await problemsOf(curso);
  console.log(problems.length ? `FALHOU ${curso.host}\n  ${problems.join('\n  ')}` : `ok     ${curso.host}`);
  if (problems.length) process.exitCode = 1;
}
