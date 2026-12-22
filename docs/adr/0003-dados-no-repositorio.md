# Os dados do período são um JSON no repositório

Currículo e horários ficam em `src/campi/<câmpus>/<curso>/dados.json`, embutidos no build. Cada mudança na `main` publica o site de novo, então ele nunca precisa buscar dados fora.

O app já buscou esse arquivo no GitHub ao abrir, para atualizar cópias baixadas do HTML. Saiu porque ninguém distribui o arquivo, e era uma conexão externa a mais (ADR 0002).

## Consequências

- Corrigir um horário é um commit no JSON, conferido por `npm run validate`.
- Uma cópia baixada do HTML fica com os horários do dia em que foi baixada.
