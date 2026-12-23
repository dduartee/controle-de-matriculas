import { curso, plan } from '../atual.ts';
import { toLink } from './planejador.ts';

let received: string[] = [];
let changed = (): void => {};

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

export const forgetLink = (): void => {
  received = [];
  changed();
};

/** Para o `useSyncExternalStore` da única tela que usa o link. */
export const receivedLink = (): string[] => received;
export function onLinkChange(notify: () => void): () => void {
  // Link colado numa aba em que o app já está aberto: a página não recarrega.
  const again = () => {
    takeLink();
    notify();
  };
  changed = notify;
  addEventListener('hashchange', again);
  return () => {
    changed = () => {};
    removeEventListener('hashchange', again);
  };
}

/** No HTML baixado, o link aponta para o site: um caminho do computador não abre para mais ninguém. */
export const linkOf = (planned: ReadonlySet<string>): string =>
  (location.protocol.startsWith('http') ? location.origin + location.pathname : `https://${curso.host}/${curso.path}`) +
  toLink(planned);
