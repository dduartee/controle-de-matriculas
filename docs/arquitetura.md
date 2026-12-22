# Arquitetura

Termos do domínio em [`GLOSSARY.md`](../GLOSSARY.md); decisões e motivos em [`adr/`](adr/).

```
  Campus ─► Curso (dados.json) ──► catálogo ──► builds, página de escolha, api/
              │
              ▼
          Planejador ◄── link (?e=), BoletimSigaa ◄── pdfText ◄── boletim em PDF
              │  regras puras
       ┌──────┴───────────────┬──────────────────────┐
       ▼                      ▼                      ▼
 state/usePlanner          colinha             preview + api/
 (localStorage)       (PNG no navegador)     (prévia, no servidor)
       │
       ▼
 App ─► etapas em components/
```

## Módulos

Cada curso é um build próprio, em `dist/<câmpus>/<curso>/`; cada domínio abre o seu. Ver [ADR 0006](adr/0006-um-build-por-curso.md).

| Módulo | O que esconde |
|---|---|
| `src/campi/campus.ts` | `Campus`: horas das aulas, calendário e sábados letivos. Vale para todos os cursos dele. |
| `src/campi/curso.ts` | `Curso`: disciplinas, vínculos entre elas, turnos, textos e endereço. Só fatos. |
| `src/campi/<câmpus>/<curso>/` | A configuração e os dados do período de um curso. |
| `src/campi/catalogo.ts` | A lista de cursos do site. |
| `src/campi/rotas.ts` | As rotas da Vercel, geradas do catálogo: o que cada domínio abre. Ver [publicação](publicacao.md). |
| `src/lib/planejador.ts` | `Planejador`: todas as regras de um curso (liberar, choque, avisos, caminho e formato do link). Cada ação recebe o estado e devolve outro. |
| `src/atual.ts` | O curso desta página, já com o `Planejador` e o `BoletimSigaa` dele. |
| `src/state/usePlanner.ts` | Ligação das regras com o React e o salvamento. É o único que lê e grava o estado salvo. |
| `src/lib/pdfText.ts`, `boletim.ts` | Adaptador do boletim do SIGAA (`BoletimSigaa`): leitura do PDF e do texto do boletim. Saem só as disciplinas aprovadas e em curso, com o período letivo, e o primeiro nome para a saudação; notas, faltas e o resto ficam para trás. |
| `src/lib/colinha.ts` | O desenho das formas da colinha e o ajuste à folha 3:4. Entram o estado e a forma, sai um PNG. |
| `src/lib/link.ts` | O endereço do navegador: recebe o link uma vez e o limpa. |
| `src/lib/preview.ts`, `api/` | A prévia do link, no servidor. São duas funções para todos os cursos; o curso vem em `?curso=`. |
| `scripts/build.ts` | A montagem de `dist/`: um HTML por curso, a página de escolha e os atalhos. |
| `src/lib/arm.ts` | A geometria do braço do Início; `RobotWeek.tsx` desenha e anima. |
| `src/components/oficina/` | As máquinas do Início de Mecânica (pistões, torno e solda) e o sorteio de uma por acesso. |
| `src/components` | As etapas (Início, Aprovadas, Próximas, Horários) e as peças que elas dividem (`ui.tsx`, `Board.tsx`). |

## Regras que o código precisa manter

- `src/lib` não importa de `components`, `state` nem `theme.ts`. As cores usadas fora da tela ficam em `lib/colors.ts`.
- Só telas, `state` e o que roda apenas no navegador (`colinha.ts`, `link.ts`) importam `src/atual.ts`. Regras, testes e servidor recebem o curso por parâmetro.
- As telas nunca importam o catálogo: levariam os dados de todos os cursos para cada HTML.
- Nenhum código pergunta qual é o curso. O que varia é configuração em `Curso` ou `Campus`; subclasse, só para uma regra que os outros não têm.
- `planejador.ts` não usa DOM nem React: roda no navegador, nos testes e no servidor.
- `takeLink()` roda antes da medição de visitas, em `main.tsx`.
- O nome do estudante fica fora de `State`, que é o que se salva.
- As escolhidas nunca incluem aprovadas; quem garante isso são as ações de `Planejador`.
- Em disciplinas e horários, vermelho é só para choque e âmbar só para falta de pré-requisito. As cores de semestre e de escolhida não usam vermelho.

## Curso novo

1. Câmpus novo: crie `src/campi/<câmpus>/campus.ts` com um `Campus`. Se as aulas tiverem outras horas, declare-as ali em vez de usar `AULAS_IFSC`.
2. Crie `src/campi/<câmpus>/<curso>/` com `dados.json` (formato em `schema.json`), `logo.ts`, `inicio.ts` (a cena do Início, que só entra na página desse curso) e `index.ts`, que exporta um `Curso`.
3. Ponha a imagem da prévia em `public/` e acrescente o curso em `catalogo.ts`.
4. Rode `npm run rotas`, `npm run validate`, `npm test` e `npm run build`. Os testes do catálogo passam a valer para ele, e a página de escolha, o endereço e a prévia saem sozinhos.
5. Ligue o domínio do curso, como em [publicação](publicacao.md).

As telas contam com quatro aulas por turno. Um câmpus diferente disso exige mudar a semana e a colinha; o teste do catálogo avisa.
