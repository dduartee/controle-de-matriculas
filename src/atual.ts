// O curso desta página. Cada build tem um só: `#curso` aponta para a pasta dele (vite.config.ts).
// Só as telas e o que roda no navegador importam daqui; regras, testes e servidor recebem o curso por parâmetro.
import curso from '#curso';
import { BoletimSigaa } from './lib/boletim.ts';
import { Planejador } from './lib/planejador.ts';

export { curso };
export const plan = new Planejador(curso);
export const boletim = new BoletimSigaa(curso);
