import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type UserConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { cursoEm, PRIMEIRO } from './src/campi/catalogo.ts';
import type { Curso } from './src/campi/curso.ts';

/** Um curso por build, num único HTML autocontido em dist/<câmpus>/<curso>/. */
export function configOf(curso: Curso): UserConfig {
  const texts: Record<string, string> = {
    course: curso.name,
    campus: curso.campus.name,
    semester: curso.semesterLabel,
    headline: curso.headline,
    icon: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" color="#2C7A7B">${curso.logo}</svg>`)}`,
    url: `https://${curso.host}/${curso.path}`,
    image: `https://${curso.host}/${curso.image}`,
  };
  const file = (name: string) => fileURLToPath(new URL(`./src/campi/${curso.path}/${name}`, import.meta.url));
  return {
    resolve: { alias: { '#curso': file('index.ts'), '#inicio': file('inicio.ts') } },
    plugins: [
      react(),
      viteSingleFile(),
      {
        name: 'textos-do-curso',
        transformIndexHtml: {
          order: 'pre',
          handler: (html) => html.replace(/\{\{(\w+)\}\}/g, (_, k: string) => texts[k]),
        },
      },
    ],
    publicDir: false, // public/ é do site inteiro: scripts/build.ts copia para dist/
    build: {
      outDir: `dist/${curso.path}`,
      target: 'es2022',
      cssCodeSplit: false,
      assetsInlineLimit: 100_000_000,
    },
  };
}

/** Desenvolvimento: `CURSO=xanxere/mec npm run dev`; sem dizer, o primeiro. */
const asked = process.env.CURSO;
const curso = asked ? cursoEm(asked) : PRIMEIRO;
if (!curso) throw new Error(`Curso desconhecido: ${asked}`);
export default defineConfig(configOf(curso));
