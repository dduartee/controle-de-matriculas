# Cada curso é um único arquivo HTML

O build junta código, estilos, fontes e dados de um curso em `dist/<câmpus>/<curso>/index.html`, sem CDN; a divisão por curso está no [ADR 0006](0006-um-build-por-curso.md). Assim o mesmo arquivo é o site e também pode ser baixado e aberto direto do computador, sem instalar nada e sem internet.

## Consequências

- O arquivo passa de 900 KB e é baixado inteiro na primeira visita; não há carregamento por partes.
- Dependência nova no app pesa para todos. O que serve só ao servidor (`api/`) não entra no HTML.
- O código precisa funcionar em `file://`: as etapas não têm endereço próprio, e o link gerado ali aponta para o site.
- A imagem da prévia (`public/`) fica fora do HTML, porque os apps de mensagem exigem um endereço próprio para ela.
