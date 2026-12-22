import { SITE } from './observability.ts';
import { fromHash, toHash } from './planner.ts';

let received: string[] = [];

/** Guarda as escolhidas do link e limpa o endereço, para recarregar a página não trazê-las de novo. */
export function takeLink(): string[] {
  const codes = fromHash(location.hash);
  if (codes.length) {
    received = codes;
    history.replaceState(null, '', location.pathname + location.search);
  }
  return received;
}

export const forgetLink = (): void => void (received = []);

/** No HTML baixado, o link aponta para o site: um caminho do computador não abre para mais ninguém. */
export const linkOf = (planned: ReadonlySet<string>): string =>
  (location.protocol.startsWith('http') ? location.origin + location.pathname : `https://${SITE}/`) + toHash(planned);
