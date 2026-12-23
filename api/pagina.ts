// Entrega a página de um link com ?e= já com a prévia das escolhidas (vercel.json manda só esses links para cá).
import { cursoEm, PRIMEIRO } from '../src/campi/catalogo.ts';
import { Planejador, toLink } from '../src/lib/planejador.ts';
import { withPreview } from '../src/lib/preview.ts';

export async function GET(request: Request): Promise<Response> {
  const { origin, search, searchParams } = new URL(request.url);
  const plan = new Planejador(cursoEm(searchParams.get('curso') ?? '') ?? PRIMEIRO);
  const { path } = plan.curso;
  const codes = plan.fromLink(search);
  try {
    // Sem seguir redirecionamentos: numa prévia protegida da Vercel, viria a tela de login no lugar do app.
    const page = await fetch(`${origin}/${path}`, { redirect: 'manual' });
    if (!page.ok) throw new Error(`página: ${page.status}`);
    return new Response(withPreview(await page.text(), plan, codes, origin), {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=86400' },
    });
  } catch (e) {
    console.error(e);
    // Sem a prévia, mas as escolhidas abrem do mesmo jeito: o app também lê o que vem depois do #.
    return new Response(null, {
      status: 302,
      headers: { location: `/${path}${toLink(new Set(codes)).replace('?', '#')}`, 'cache-control': 'no-store' },
    });
  }
}
