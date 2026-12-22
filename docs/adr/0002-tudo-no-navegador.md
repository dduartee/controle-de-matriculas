# Privacidade total: tudo roda e fica no navegador

O app é só do lado do cliente. Não há conta nem banco de dados, e nada do que o estudante marca é salvo ou calculado fora do navegador: aprovadas, escolhidas e boletim ficam no `localStorage`, e o PDF do boletim é lido ali mesmo. O boletim traz dados pessoais que o app não precisa receber.

## O que sai do navegador

- **Contagem de visitas e velocidade de carregamento**, sem cookies e só no site. As escolhidas saem do endereço antes de a medição começar.
- **Link das escolhidas**, só se o estudante enviar: quem o abre manda os códigos das disciplinas ao servidor, que monta a prévia (ADR 0004 e 0005).
- **Busca de dados mais novos no GitHub**, só no HTML baixado e sem enviar nada do estudante (ADR 0003).

Qualquer conexão nova é uma mudança desta decisão, não um detalhe.

## Consequências

- Trocar de aparelho ou de navegador perde tudo, menos as escolhidas, que podem ir pelo link.
- As chaves `planejador-eca:*` são anteriores ao nome atual do app e não mudam: renomeá-las apagaria o que as pessoas salvaram.
- Aprovadas e boletim nunca entram em link, colinha, prévia ou medição.
- Do nome no boletim fica só o primeiro, para a saudação, na memória da página: some ao recarregar e não vai nem para o `localStorage`.
