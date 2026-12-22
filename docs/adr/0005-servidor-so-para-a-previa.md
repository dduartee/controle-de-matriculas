# O servidor existe só para a prévia do link

Apps de mensagem não executam JavaScript, então a prévia das escolhidas precisa vir pronta do servidor. Duas funções na Vercel cuidam disso: `api/pagina.ts` troca as etiquetas `og:` da página e `api/imagem.tsx` desenha a imagem. Só endereços com `?e=` passam por elas; o resto do site continua estático.

## Opções consideradas

- **Middleware na página inicial**: rodaria em toda visita, e uma falha nele derrubaria o site inteiro.
- **Só a imagem fixa**: sem servidor, mas não mostra as disciplinas.

## Consequências

- Se a função da página não conseguir montar a prévia, redireciona para `#e=` e as escolhidas abrem do mesmo jeito.
- As funções usam as mesmas regras do app (`src/lib/`), que por isso não podem depender do navegador ao serem importadas.
- `vercel.json` é gerado do catálogo (`npm run rotas`) e usa `routes`, não `rewrites`: a regra precisa valer antes do arquivo estático `/`.
- `vercel dev` ignora essa rota; para conferi-la é preciso uma prévia na Vercel.
