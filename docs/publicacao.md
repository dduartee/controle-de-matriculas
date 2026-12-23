# Publicação: um código, um domínio por curso

Todos os cursos saem do mesmo repositório e do mesmo projeto na Vercel. Cada curso tem uma pasta e um domínio:

| Curso | Pasta | Domínio |
|---|---|---|
| Controle e Automação, Chapecó | `/chapeco/eca` | `controle-matriculas-eca.vercel.app` |
| Mecânica, Xanxerê | `/xanxere/mec` | `controle-matriculas-mec.vercel.app` |

O domínio é o campo `host` do curso, em `src/campi/<câmpus>/<curso>/index.ts`. Dele saem as rotas, a colinha, a prévia do link e a contagem de visitas.

## O que cada endereço abre

| Endereço | Resultado |
|---|---|
| Raiz do domínio | A pasta do curso daquele domínio |
| Raiz com `?e=` | As escolhidas, no curso daquele domínio |
| `/eca`, `/mec` | O curso do atalho |
| Pasta de outro curso | O domínio do outro curso, com as escolhidas |
| Raiz de um endereço fora da lista | A página de escolha do curso |

Cada curso fica num domínio só porque o que a pessoa marca é salvo por domínio: com dois, ela veria listas diferentes.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run rotas` | Grava `vercel.json` a partir do catálogo. Não edite esse arquivo à mão; um teste acusa se estiver desatualizado. |
| `npm run lint` | Procura problemas no código com o ESLint. |
| `npm run format` | Formata o código com o Prettier. `npm run format:check` só confere. |
| `npm test` | Roda os testes (`src/**/*.test.ts`) uma vez, com o Vitest. `npm run test:watch` repete a cada mudança. |
| `npm run build` | Monta `dist/` com todos os cursos. |
| `npm run conferir` | Confere os domínios publicados: raiz, atalho, prévia e passagem entre cursos. Não altera nada. Aceita um curso: `npm run conferir -- xanxere/mec`. |

## Publicar uma mudança

Ao fazer um commit, o husky roda o `lint-staged`: ESLint e Prettier corrigem os arquivos que entram nele, e o commit para se sobrar erro.

1. `npm run lint`, `npm run format:check`, `npm run validate`, `npm test` e `npm run build`.
2. Envie para a `main`. A Vercel publica todos os domínios de uma vez.
3. `npm run conferir`.

A cada pull request e envio para a `main`, o GitHub repete o passo 1: ESLint e Prettier em `.github/workflows/lint.yml`, o resto em `conferir.yml`. Ele só avisa: a Vercel publica mesmo se a checagem falhar, por isso o passo 1 vem antes do envio.

Se algo der errado, volte para a publicação anterior no painel da Vercel. Isso vale para todos os cursos.

## Domínio de um curso novo

1. Preencha `host` e rode `npm run rotas`.
2. Publique.
3. Só então ligue o domínio ao projeto, em Settings → Domains. Antes disso, ele abriria uma versão sem o curso.
4. `npm run conferir`.

## Trocar de domínio

Não basta redirecionar: **o que cada pessoa salvou não vai junto**, e todos começariam do zero. A passagem dos dados ainda não existe no app. Antes de trocar:

1. Faça uma página no domínio antigo que leia o que está salvo e leve ao novo depois do `#`, que não chega ao servidor.
2. O novo salva e limpa o endereço.
3. Mantenha o antigo ligado ao projeto: um nome `.vercel.app` solto pode ser pego por outra pessoa.
