# Controle e ~~Automação~~ de Matrículas

Veja sua semana montada antes de fazer a matrícula no IFSC.

| Curso | Câmpus | Site |
|---|---|---|
| Engenharia de Controle e Automação | Chapecó | https://controle-matriculas-eca.vercel.app |
| Engenharia Mecânica | Xanxerê | https://controle-matriculas-mec.vercel.app |

> **Projeto independente, sem vínculo com nenhuma instituição.** É um apoio para visualizar os horários.

- Marque as disciplinas aprovadas ou importe o boletim do SIGAA em PDF.
- Veja quais estão liberadas, o que cada uma abre no curso e os choques de horário.
- Monte seus horários da semana e acompanhe o caminho até as disciplinas escolhidas.
- Baixe ou compartilhe a colinha, uma imagem dos horários para consultar na hora da matrícula.
- Envie suas escolhidas por link, para continuar em outro aparelho ou outra pessoa alterar.

## Privacidade

Tudo roda e fica no seu navegador. Não há conta, cadastro nem banco de dados.

**O que fica salvo, só no seu aparelho:** as disciplinas aprovadas e escolhidas, os pedidos de quebra que você marcou e, se importar o boletim, o período de cada disciplina. "Limpar" apaga tudo isso. Ficam também dois detalhes do desenho do Início, sem dado seu: qual animação apareceu por último e se você já mexeu no braço robótico.

**O boletim** é lido no próprio navegador e o PDF nunca é enviado. Notas, faltas e reprovações são descartadas na leitura. Do seu nome, só o primeiro aparece na saudação, e some ao recarregar a página.

**O que sai do navegador**

| Quando | O que vai | Para onde |
|---|---|---|
| Você envia o link das escolhidas | Os códigos das disciplinas (`?e=`) | A quem você enviar e, quando o link é aberto, ao servidor na Vercel, que monta a prévia mostrada em apps como o WhatsApp |
| Você compartilha a colinha | A imagem dos horários e o link | Ao app que você escolher |
| Você abre o site | Visita e velocidade de carregamento: página, site de origem, localização aproximada, navegador e tipo de aparelho | À [Vercel](https://vercel.com/docs/analytics/privacy-policy), sem cookies |

- Aprovadas, boletim e nome nunca entram no link, na colinha nem na contagem de visitas.
- As escolhidas são retiradas do endereço antes de a visita ser contada.
- Não guardamos os links. A Vercel, que hospeda o site, pode manter registros de acesso com o endereço aberto e uma cópia temporária da prévia.
- Os links para o SIGAA e o IFSC abrem os sites deles, com as regras deles.

## Dados

Horários e requisitos vêm de documentos públicos do IFSC: as grades de horários dos câmpus e os currículos no SIGAA ([Controle e Automação](https://sigaa.ifsc.edu.br/sigaa/public/curso/curriculo.jsf?lc=pt_BR&id=2399549), [Mecânica](https://sigaa.ifsc.edu.br/sigaa/public/curso/curriculo.jsf?lc=pt_BR&id=13325678)). As datas de cada fonte aparecem no rodapé do app. Em caso de diferença, vale o documento oficial.

Achou um erro? Abra uma issue com o curso e o nome da disciplina.

## Rodar

```sh
npm install
npm run dev      # desenvolvimento, em Controle e Automação
CURSO=xanxere/mec npm run dev # o mesmo, em Mecânica
npm test         # regras e leitura do boletim
npm run validate # confere os dados de horário
npm run build    # gera uma página por curso em dist/
```

As regras ficam em `src/lib/`, a interface em `src/components/` e cada curso tem sua pasta em `src/campi/`. Para acrescentar um curso, siga a [arquitetura](docs/arquitetura.md); para domínios e publicação, o [guia](docs/publicacao.md). Os termos usados estão em `GLOSSARY.md`, a organização do código em [`docs/arquitetura.md`](docs/arquitetura.md) e o motivo de cada decisão em [`docs/adr/`](docs/adr/).

## Licença

Código sob a [licença MIT](LICENSE). Os horários e requisitos são informações públicas do IFSC e não fazem parte dela.
