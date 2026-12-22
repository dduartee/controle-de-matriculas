# Um build por curso, em pastas do mesmo site

O site atende vários cursos e câmpus, cada um em `/<câmpus>/<curso>`: `/chapeco/eca` (Controle e Automação) e `/xanxere/mec` (Mecânica, só no noturno). Cada um é um HTML próprio, com só os seus dados, e a raiz de um endereço sem curso pergunta qual é.

- **Por quê:** mantém o HTML único de cada curso (ADR 0001), e quem abre um não carrega o outro. O código é o mesmo; o que muda é configuração em `src/campi/`.
- **Alternativas:** um site por curso duplicaria a publicação; escolher o curso dentro do app misturaria os dados salvos e os links.
- **Câmpus no endereço:** dois câmpus podem ter o mesmo curso. `/eca` e `/mec` são atalhos, e um atalho divulgado não muda de curso.
- **Um domínio por curso, um projeto só:** cada domínio abre o seu curso, e a pasta de outro curso leva ao domínio dele. Um projeto por domínio exigiria publicar cada curso separado, com risco de versões diferentes. Ver [publicação](../publicacao.md).
- **Classes:** `Campus`, `Curso` e `Planejador` recebem o que precisam ao serem criados, sem variável global. Por isso duas funções no servidor atendem todos os cursos. Disciplinas e o estado do estudante continuam dados simples, porque são salvos e o React depende disso.
- **Links antigos:** na raiz, `?e=` e `#e=` continuam abrindo Controle e Automação. O que está salvo depende do endereço do site: mudar o domínio faz cada pessoa começar do zero no novo.
- **Optativas:** em Mecânica aparecem com etiqueta e não contam para completar o semestre. Em Controle e Automação continuam fora do app.
