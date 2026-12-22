# Arquitetura

Termos do domínio em [`GLOSSARY.md`](../GLOSSARY.md); decisões e motivos em [`adr/`](adr/).

```
            planner.data.json ──► src/data ◄── versão mais nova na main do GitHub (só no HTML baixado)
                                     │
                                     ▼
  boletim em PDF ─► pdfText ─► boletim ─► planner ◄── link (?e=)
                                     │  regras puras
             ┌───────────────────────┼──────────────────────┐
             ▼                       ▼                      ▼
      state/usePlanner           colinha               preview + api/
      (localStorage)          (PNG no navegador)     (prévia, no servidor)
             │
             ▼
       App ─► etapas em components/
```

## Módulos

| Módulo | O que esconde |
|---|---|
| `src/data` | De onde vêm os dados: embutidos ou a versão mais nova guardada. Quem usa só vê `PLANNER`. |
| `src/lib/planner.ts` | Todas as regras: liberar, choque, avisos, caminho e formato do link. Cada ação recebe o estado e devolve outro. |
| `src/state/usePlanner.ts` | Ligação das regras com o React e o salvamento. É o único que lê e grava o estado salvo. |
| `src/lib/pdfText.ts`, `boletim.ts` | Leitura do PDF e do texto do boletim. Saem só as disciplinas aprovadas e em curso, com o período letivo, e o primeiro nome para a saudação; notas, faltas e o resto ficam para trás. |
| `src/lib/colinha.ts` | O desenho das formas da colinha e o ajuste à folha 3:4. Entram o estado e a forma, sai um PNG. |
| `src/lib/link.ts` | O endereço do navegador: recebe o link uma vez e o limpa. |
| `src/lib/preview.ts`, `api/` | A prévia do link, no servidor. |
| `src/lib/arm.ts` | A geometria do braço do Início; `RobotWeek.tsx` desenha e anima. |
| `src/components` | As etapas (Início, Aprovadas, Próximas, Horários) e as peças que elas dividem (`ui.tsx`, `Board.tsx`). |

## Regras que o código precisa manter

- `src/lib` não importa de `components`, `state` nem `theme.ts`. As cores usadas fora da tela ficam em `lib/colors.ts`.
- `planner.ts` não usa DOM nem React: roda no navegador, nos testes e no servidor.
- `takeLink()` roda antes da medição de visitas, em `main.tsx`.
- O nome do estudante fica fora de `State`, que é o que se salva.
- As escolhidas nunca incluem aprovadas; quem garante isso são as ações de `planner.ts`.
- Em disciplinas e horários, vermelho é só para choque e âmbar só para falta de pré-requisito. As cores de semestre e de escolhida não usam vermelho.
