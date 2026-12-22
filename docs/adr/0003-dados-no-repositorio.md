# Os dados do período são um JSON no repositório

Currículo e horários ficam em `src/data/planner.data.json`, embutidos no build. O HTML baixado também busca esse arquivo na `main` do GitHub ao abrir e guarda a versão mais nova, para não ficar com horários antigos. O site não busca: cada mudança na `main` já o publica de novo.

## Consequências

- A `main` é uma interface pública: mudar o caminho ou o formato do JSON deixa sem atualização os arquivos já baixados.
- O dado baixado só é aceito se tiver a mesma forma, os mesmos dias e aulas e nenhuma disciplina a menos. Senão, vale o embutido.
- Corrigir um horário é um commit no JSON com `generatedAt` mais novo, conferido por `npm run validate`.
