// As rotas da Vercel, geradas do catálogo. Um projeto só atende todos os domínios; o que muda é o que cada raiz abre.
import { CURSOS, PRIMEIRO } from './catalogo.ts';

const withPicks = { type: 'query', key: 'e' };
const at = (host: string) => ({ type: 'host', value: host });

/** A ordem importa: vale a primeira que combinar. */
const routes = () => [
  // Curso aberto pelo domínio de outro: vai para o dele, para tudo que a pessoa marca ficar num lugar só.
  ...CURSOS.flatMap((c) =>
    CURSOS.filter((o) => o !== c).flatMap((o) => {
      const src = `/${c.path}/?`;
      return [
        {
          src,
          has: [at(o.host), { ...withPicks, value: '(?<e>.*)' }],
          status: 307,
          headers: { Location: `https://${c.host}/?e=$e` },
        },
        { src, has: [at(o.host)], status: 307, headers: { Location: `https://${c.host}/` } },
      ];
    }),
  ),
  // Raiz de cada domínio: com escolhidas, a página com a prévia; sem, a pasta do curso.
  ...CURSOS.flatMap((c) => [
    { src: '/', has: [at(c.host), withPicks], dest: `/api/pagina?curso=${c.path}` },
    { src: '/', has: [at(c.host)], status: 307, headers: { Location: `/${c.path}` } },
  ]),
  // Outros endereços (teste da Vercel, domínio futuro): a raiz pergunta o curso, e links antigos abrem o primeiro.
  { src: '/', has: [withPicks], dest: `/api/pagina?curso=${PRIMEIRO.path}` },
  { src: '/((?!api/)[a-z0-9-]+/[a-z0-9-]+)/?', has: [withPicks], dest: '/api/pagina?curso=$1' },
];

export const vercelJson = (): string =>
  `{\n  "$schema": "https://openapi.vercel.sh/vercel.json",\n  "routes": [\n${routes()
    .map((r) => `    ${JSON.stringify(r)}`)
    .join(',\n')}\n  ]\n}\n`;
