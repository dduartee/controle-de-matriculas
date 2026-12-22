// Todos os cursos do site. Daqui saem os builds, a página de escolha, os atalhos, a prévia dos links e os testes.
// As telas não importam este arquivo: levariam os dados de todos os cursos para o HTML de cada um.
import eca from './chapeco/eca/index.ts';
import type { Curso } from './curso.ts';
import mec from './xanxere/mec/index.ts';

export const CURSOS: readonly Curso[] = [eca, mec];

/** Pelo endereço ("chapeco/eca"). */
export const cursoEm = (path: string): Curso | undefined => CURSOS.find((c) => c.path === path);
/** O que os links antigos, sem curso no endereço, abrem. */
export const PRIMEIRO = eca;
