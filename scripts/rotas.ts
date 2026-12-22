// Grava vercel.json a partir do catálogo. A Vercel lê esse arquivo antes do build, por isso ele fica no repositório.
import { writeFileSync } from 'node:fs';
import { vercelJson } from '../src/campi/rotas.ts';

writeFileSync(new URL('../vercel.json', import.meta.url), vercelJson());
