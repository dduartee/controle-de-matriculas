// Prévia do link das escolhidas em WhatsApp e afins: troca as etiquetas og: de index.html. Roda no servidor (api/).
import { toLink, type Planejador } from './planejador.ts';
import { esc, plural } from './text.ts';

/** Sem disciplinas conhecidas no link, a página fica como está. */
export function withPreview(html: string, plan: Planejador, codes: readonly string[], origin: string): string {
  if (codes.length === 0) return html;
  const { curso } = plan;
  const query = toLink(new Set(codes));
  const tags = {
    'og:title': `Meus horários ${curso.semesterLabel}: ${plural(codes.length, 'disciplina', 'disciplinas')}`,
    'og:description': `${plural(plan.lessonsPerWeek(codes), 'aula', 'aulas')}/semana. Abra para ver ou alterar uma cópia.`,
    'og:url': `${origin}/${curso.path}${query}`,
    'og:image': `${origin}/api/imagem${query}&curso=${curso.path}`,
    'og:image:alt': curso.namesOf(codes),
  };
  return Object.entries(tags).reduce(
    (page, [name, value]) =>
      page.replace(new RegExp(`(<meta property="${name}" content=")[^"]*`), (_, start: string) => start + esc(value)),
    html,
  );
}
