// Prévia do link das escolhidas em WhatsApp e afins: troca as etiquetas og: de index.html. Roda no servidor (api/).
import { META, lessonsPerWeek, namesOf, toLink } from './planner.ts';
import { esc, plural } from './text.ts';


/** Sem disciplinas conhecidas no link, a página fica como está. */
export function withPreview(html: string, codes: readonly string[], origin: string): string {
  if (codes.length === 0) return html;
  const query = toLink(new Set(codes));
  const tags = {
    'og:title': `Meus horários ${META.semesterLabel}: ${plural(codes.length, 'disciplina', 'disciplinas')}`,
    'og:description': `${plural(lessonsPerWeek(codes), 'aula', 'aulas')}/semana. Abra para ver ou alterar uma cópia.`,
    'og:url': `${origin}/${query}`,
    'og:image': `${origin}/api/imagem${query}`,
    'og:image:alt': namesOf(codes),
  };
  return Object.entries(tags).reduce((page, [name, value]) => page.replace(new RegExp(`(<meta property="${name}" content=")[^"]*`), (_, start: string) => start + esc(value)), html);
}
