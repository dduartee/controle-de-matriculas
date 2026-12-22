import { Curso } from '../../curso.ts';
import type { CursoDados } from '../../types.ts';
import { chapeco } from '../campus.ts';
import dados from './dados.json' with { type: 'json' };
import { LOGO } from './logo.ts';

export default new Curso({
  campus: chapeco,
  id: 'eca',
  name: 'Engenharia de Controle e Automação',
  brand: ['Controle e', 'Automação', 'de Matrículas'],
  headline: (semester) => `Esteja no “controle” dos seus horários de ${semester}`,
  turnos: ['Matutino', 'Vespertino'],
  sigaaId: 2399549,
  logo: LOGO,
  image: 'previa.png',
  dados: dados as CursoDados,
  host: 'controle-matriculas-eca.vercel.app',
  shortcut: 'eca',
  storageKey: 'planejador-eca:state',
  aliases: { 'Introdução à Engenharia de Controle e Automação': 'IEC' },
});
