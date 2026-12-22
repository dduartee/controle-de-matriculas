import { Curso } from '../../curso.ts';
import type { CursoDados } from '../../types.ts';
import { xanxere } from '../campus.ts';
import dados from './dados.json' with { type: 'json' };
import { LOGO } from './logo.ts';

export default new Curso({
  campus: xanxere,
  id: 'mec',
  name: 'Engenharia Mecânica',
  brand: ['Engenharia', 'Mecânica', 'de Matrículas'],
  headline: (semester) => `Faça seus horários de ${semester} “engrenarem”`,
  turnos: ['Noturno'],
  sigaaId: 13325678,
  logo: LOGO,
  image: 'previa-mec.png',
  dados: dados as CursoDados,
  host: 'controle-matriculas-mec.vercel.app',
  shortcut: 'mec',
});
