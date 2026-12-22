# Controle e ~~Automação~~ de Matrículas

Veja sua semana montada antes de fazer a matrícula em Engenharia de Controle e Automação.

**Abrir o site:** https://controle-matriculas-eca.vercel.app

> **Projeto independente, sem vínculo com nenhuma instituição.** É um apoio para visualizar os horários.

- Marque as disciplinas aprovadas ou importe o boletim do SIGAA em PDF.
- Veja quais estão liberadas, o que cada uma abre no curso e os choques de horário.
- Monte seus horários da semana e acompanhe o caminho até as disciplinas escolhidas.
- Baixe ou compartilhe a colinha, uma imagem dos horários para consultar na hora da matrícula.
- Envie suas escolhidas por link, para continuar em outro aparelho ou outra pessoa alterar.

O app roda no navegador, e o boletim nunca é enviado. As escolhas só saem dele se você compartilhar: o link das escolhidas leva os códigos das disciplinas (`?e=`), e o site os usa para montar a prévia que aparece em apps como o WhatsApp. Ao abrir, o app busca neste repositório se há dados mais novos. O site publicado também conta visitas e mede a velocidade com a Vercel, sem cookies; o HTML baixado ou gerado por você não mede nada.

## Dados

Horários e requisitos vêm de documentos públicos do IFSC: a [grade de horários do câmpus](https://www.ifsc.edu.br/web/campus-chapeco/horario-de-aula) e os [currículos no SIGAA](https://sigaa.ifsc.edu.br/sigaa/public/curso/curriculo.jsf?lc=pt_BR&id=2399549). As datas de cada fonte aparecem no rodapé do app. Em caso de diferença, vale o documento oficial.

Achou um erro? Abra uma issue com o nome da disciplina.

## Rodar

```sh
npm install
npm run dev      # desenvolvimento
npm test         # regras e leitura do boletim
npm run validate # confere os dados de horário
npm run build    # gera um único arquivo: dist/index.html
```

As regras ficam em `src/lib/`, a interface em `src/components/` e os dados de 2027/1 em `src/data/planner.data.json`. Os termos usados estão em `GLOSSARY.md`.

## Licença

Código sob a [licença MIT](LICENSE). Os horários e requisitos são informações públicas do IFSC e não fazem parte dela.
