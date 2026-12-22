import { curso, plan } from '../atual.ts';
import { toLink } from './planejador.ts';

let received: string[] = [];

/** Guarda as escolhidas do link e limpa o endereço, para recarregar a página não trazê-las de novo. */
export function takeLink(): string[] {
  const url = new URL(location.href);
  const inHash = plan.fromLink(url.hash); // links antigos, com #e=
  const codes = inHash.length ? inHash : plan.fromLink(url.search);
  if (inHash.length) url.hash = '';
  if (codes.length) received = codes;
  if (inHash.length || url.searchParams.has('e')) {
    url.searchParams.delete('e');
    history.replaceState(null, '', url.pathname + url.search + url.hash);
  }
  return received;
}

export const forgetLink = (): void => void (received = []);

/** No HTML baixado, o link aponta para o site: um caminho do computador não abre para mais ninguém. */
export const linkOf = (planned: ReadonlySet<string>): string =>
  (location.protocol.startsWith('http') ? location.origin + location.pathname : `https://${curso.host}/${curso.path}`) + toLink(planned);
