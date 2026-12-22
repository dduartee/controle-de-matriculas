# Controle e ~~Automação~~ de Matrículas

App em que o estudante de um curso do IFSC declara o que já foi aprovado e planeja a matrícula de 2027/1, conferindo disciplinas liberadas, grade semanal, choques e o caminho até as escolhidas.

## Currículo

**Câmpus**:
Unidade do IFSC. Define as horas das aulas, o calendário e os sábados letivos de todos os seus cursos.
_Avoid_: campus (em texto de tela), unidade, polo

**Curso**:
Graduação oferecida num câmpus, com matriz, turnos e horários próprios. O mesmo nome em dois câmpus são dois cursos.
_Avoid_: engenharia (sozinho), graduação; "curso" para disciplina

**Disciplina**:
Unidade da matriz do curso, com código curto (ex.: CAN), nome, que é o que a interface mostra (o código só aparece nos detalhes e serve à busca), semestre, pré-requisitos, co-requisitos e exigência de período.
_Avoid_: matéria, cadeira, curso, componente

**Semestre do curso**:
Posição da disciplina na matriz, de 1º a 10º; é o agrupamento padrão das listas e das cores do caminho.
_Avoid_: fase, período

**Período letivo**:
Janela de oferta e planejamento identificada por ano e semestre (ex.: 2027/1); os horários e a grade valem para ele.
_Avoid_: semestre (sozinho), semestre letivo, época

**Pré-requisito**:
Disciplina que precisa estar aprovada para que outra seja liberada. É o único vínculo que bloqueia.
_Avoid_: requisito, dependência

**Co-requisito**:
Disciplina que precisa ser cursada antes ou junto com outra; não bloqueia, só gera aviso quando não está aprovada nem escolhida.
_Avoid_: pré-requisito fraco, correquisito

**Exigência de período**:
Semestre do curso a partir do qual a coordenação permite cursar uma disciplina (ex.: 6º para ADE); o app só avisa, não verifica.
_Avoid_: semestre mínimo, mínimo de semestre

## Estudante e estados

**Aprovada**:
Disciplina que o estudante já cursou com aprovação; conta para liberar pré-requisitos. Aprovar uma disciplina implica aprovar seus pré-requisitos ainda não aprovados.
_Avoid_: marcada, cursada, concluída

**Mais avançadas**:
Disciplinas mais para frente no curso em que o estudante já passou, pedidas na primeira visita; delas o app deduz as aprovadas (só os pré-requisitos; o resto dos semestres anteriores entra apenas se o estudante marcar).
_Avoid_: últimas cursadas, recentes

**Boletim**:
Boletim Individual do SIGAA, importado em PDF; define as aprovadas pelo resultado de cada disciplina, casada pelo nome. O primeiro nome do estudante serve só para a saudação: some ao recarregar e nunca é salvo nem compartilhado.
_Avoid_: histórico, extrato

**Em curso**:
Disciplina matriculada no boletim, ainda sem resultado; só conta como aprovada se o estudante disser, ao importar, que espera passar. Aparece em azul, com o período letivo e "em curso".
_Avoid_: cursando, pendente, matriculado

**Aprovada irregular**:
Aprovada cujo pré-requisito não está aprovado (ex.: depois de desmarcar só o pré-requisito); gera aviso informativo.
_Avoid_: inconsistente, pendente

**Restante**:
Disciplina ainda não aprovada, candidata na aba Próximas, seja liberada ou bloqueada.
_Avoid_: próxima, pendente

**Liberada**:
Restante cujos pré-requisitos estão todos aprovados.
_Avoid_: elegível, disponível, apta, desbloqueada

**Bloqueada**:
Restante com ao menos um pré-requisito não aprovado; ainda pode ser escolhida.
_Avoid_: travada, impedida, não liberada

**Escolhida**:
Restante selecionada pelo estudante para cursar no período letivo; é a que ocupa a grade e entra no caminho.
_Avoid_: planejada, próxima, selecionada, matéria

**Escolhida bloqueada**:
Escolhida que segue bloqueada; aparece em âmbar e gera aviso de pré-requisito faltando.
_Avoid_: escolhida pendente, escolhida inválida

**Liberar**:
Tornar uma disciplina liberada ao satisfazer seus pré-requisitos.
_Avoid_: usar "libera" para dependentes (ex.: "desmarcar uma que libera outras"): o vínculo é do dependente para com o pré-requisito

**Dependente**:
Disciplina que tem outra como pré-requisito, direta ou transitivamente.
_Avoid_: filha, sucessora, liberada por

**Dependente aprovada**:
Dependente que está aprovada; desmarcar uma disciplina com dependente aprovada pede confirmação: desmarcar só ela, desmarcar com os dependentes, ou cancelar.
_Avoid_: disciplina liberada (para o dependente)

**Foco (em foco)**:
Disciplina destacada na aba Próximas; o destaque não altera a escolha e acende a cadeia no hover ou foco.
_Avoid_: selecionada, ativa

**Objetivo**:
Restante que o estudante quer cursar um dia; acende os pré-requisitos que ainda faltam até ela, sem escolher nada.
_Avoid_: alvo, meta

**Optativa**:
Disciplina que o estudante escolhe entre várias; não conta para completar o semestre.
_Avoid_: eletiva

**Quebra de pré-requisito**:
Dispensa de um pré-requisito não aprovado, pedida à coordenação e decidida com o Colegiado; no app o estudante só marca que vai pedir ("Vou pedir quebra"), e nada é enviado. A disciplina continua bloqueada, mas o aviso deixa de ser grave.
_Avoid_: liberação, dispensa (é o resultado de validação no boletim)

## Horários e grade

**Colinha**:
Imagem da grade e das escolhidas, baixada ou enviada na última etapa para consultar durante a matrícula. Nunca traz aprovadas nem dados do boletim.
_Avoid_: comprovante, exportação

**Forma da colinha**:
Jeito de organizar a mesma colinha: Horários (um quadro por turno), Horários unificados (os dois turnos num quadro só), Lista (por disciplina) ou Dia a dia (por dia).
_Avoid_: modelo, layout, tipo

**Link das escolhidas**:
Endereço do site com os códigos das escolhidas, para continuar em outro aparelho ou mandar a alguém. É uma cópia: mudar de um lado não muda do outro. Nunca traz aprovadas nem dados do boletim.
_Avoid_: link da grade, convite

**Prévia do link**:
Cartão com imagem, título e descrição que apps de mensagem mostram junto de um link. No link das escolhidas traz as disciplinas e a semana; nos outros, é a mesma para todos.
_Avoid_: miniatura, card

**Horário de oferta**:
Entrada da oferta do período letivo para uma disciplina: dia, bloco, sala, professor, turma e, às vezes, nota de vigência.
_Avoid_: aula, slot, evento

**Turma**:
Tipo de oferta da entrada de horário (Regular, CT, ISOL. VESP).
_Avoid_: classe, grupo

**Turno**:
Parte do dia com aulas: matutino, vespertino ou noturno. Cada curso usa só os seus.
_Avoid_: período (para metade do dia)

**Aula**:
Período fixo de 55 minutos; são quatro por turno, com um intervalo no meio.
_Avoid_: slot, tempo, horário

**Bloco**:
Ocorrência contígua de uma disciplina em um dia (ex.: Qua 15:40–17:30 = 2 aulas); é o retângulo colorido da grade.
_Avoid_: faixa, evento

**Nota de vigência**:
Indicação de que um horário vale só até ou a partir de uma data do período letivo (ex.: "até 22/4"). Entradas do mesmo dia e bloco com notas de sentidos opostos ("até" × "a partir") não são choque.
_Avoid_: observação, exceção

**Sábado letivo**:
Sábado que o calendário acadêmico do câmpus conta como dia letivo; pode ter aula ou evento, e o câmpus pode mudar a data.
_Avoid_: sábado de reposição, aula no sábado

**Grade semanal**:
Arranjo dos blocos das disciplinas escolhidas por dia e aula; é a representação, não o estado.
Na tela chama-se "horários" (ex.: "Seus horários", "Ver horários"); "grade" fica para o código e para o documento do câmpus.
_Avoid_: agenda; "grade" em texto de tela

**Intervalo**:
Pausa entre aulas (ex.: 09:35–09:55) e o almoço; não é aula nem bloco.
_Avoid_: faixa

**Faixa**:
Coluna lado a lado ocupada por um bloco quando ele se cruza com outro no mesmo dia; conceito de layout, não de horário.
_Avoid_: lane, raia, pista

**Aulas por semana**:
Soma das aulas de todas as disciplinas escolhidas.
_Avoid_: horas, créditos, carga horária

**Choque de horário**:
Sobreposição de dois blocos de disciplinas diferentes no mesmo dia e turno, com ao menos uma aula em comum; a mesma disciplina nunca choca consigo mesma. Com só uma das disciplinas escolhida, é choque potencial da restante.
_Avoid_: conflito, colisão, sobreposição

**Sem horário**:
Disciplina sem oferta no período letivo; fica fora da grade, não soma aulas e gera aviso informativo.
_Avoid_: sem aula, indisponível

## Caminho

**Cadeia**:
Pré-requisitos e dependentes de uma disciplina, destacados no hover ou foco da aba Próximas.
_Avoid_: trilha, árvore, caminho

**Caminho**:
Conjunto das disciplinas escolhidas mais todos os seus pré-requisitos, agrupado por semestre do curso na aba Horários.
_Avoid_: trilha, rota, grafo, cadeia

**Nova**:
Nó do caminho que é uma disciplina escolhida. Na tela aparece como "escolhida"; "nova" fica só no código.
_Avoid_: planejada, futura

**Aprovada no caminho**:
Nó do caminho que é um pré-requisito já aprovado.
_Avoid_: concluída, cursada

**Falta**:
Nó do caminho que é um pré-requisito nem aprovado nem escolhido; também nomeia o pré-requisito não aprovado de uma disciplina nos avisos ("Para cursar X, falta Y"). Na etiqueta do cartão, use "pré-requisito: Y", porque "falta" sozinha lembra ausência em aula.
_Avoid_: lacuna, pendência

**Aresta**:
Ligação de pré-requisito entre duas disciplinas do caminho, na cor do semestre de destino.
_Avoid_: seta, linha

## Avisos

**Aviso**:
Mensagem derivada do estado atual sobre um problema ou conferência, classificada em grave (choque entre escolhidas, escolhida sem pré-requisito aprovado), quebra a pedir (escolhida bloqueada para a qual o estudante vai pedir quebra) ou informativo (sem horário, exigência de período, co-requisito fora da grade, aprovada irregular). Aviso grave oferece a ação "Tirar X".
_Avoid_: alerta, erro, warning
