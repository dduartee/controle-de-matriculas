// Imagem da prévia do link (1200 × 630): as escolhidas e a semana em miniatura. Só recebe códigos de disciplinas.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from '@vercel/og';
import { cursoEm, PRIMEIRO } from '../src/campi/catalogo.ts';
import { DAYS } from '../src/campi/types.ts';
import { C, planColor } from '../src/lib/colors.ts';
import { Planejador } from '../src/lib/planejador.ts';
import { plural } from '../src/lib/text.ts';

// Caminhos por extenso: é assim que a Vercel descobre quais arquivos levar junto.
const fonts = Promise.all([
  readFile(join(process.cwd(), 'node_modules/@fontsource/inter/files/inter-latin-400-normal.woff')),
  readFile(join(process.cwd(), 'node_modules/@fontsource/inter/files/inter-latin-700-normal.woff')),
]);

/** Quantas cabem na lista; acima disso, a última linha diz quantas faltam. */
const MAX = 5;
const SLOT = 41;
const DAY = 84;

export async function GET(request: Request): Promise<Response> {
  const { search, searchParams } = new URL(request.url);
  const plan = new Planejador(cursoEm(searchParams.get('curso') ?? '') ?? PRIMEIRO);
  const { curso } = plan;
  const logo = `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" color="${C.teal}">${curso.logo}</svg>`).toString('base64')}`;
  /** Cada turno depois do primeiro desce um pouco. */
  const topOf = (slot: number) =>
    slot * SLOT + 12 * curso.slots.filter((s) => s.index <= slot && curso.opensTurno(s.index)).length;
  const codes = plan.fromLink(search);
  if (codes.length === 0) return Response.redirect(new URL(`/${curso.image}`, request.url), 302);
  const planned = new Set(codes);
  const { blocks, clashKeys } = plan.analyze(planned);
  const lanes = plan.lanesOf(blocks);
  const shown = codes.length > MAX ? codes.slice(0, MAX - 1) : codes;
  const [regular, bold] = await fonts;
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        background: '#fff',
        color: C.dark,
        fontFamily: 'Inter',
        padding: '44px 56px 0',
        borderBottom: `16px solid ${C.teal}`,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', fontSize: 30, fontWeight: 700 }}>
        <img src={logo} width={56} height={56} style={{ marginRight: 18 }} />
        {curso.brand[0]}{' '}
        <span style={{ textDecoration: 'line-through', fontWeight: 400, color: C.muted, margin: '0 8px' }}>
          {curso.brand[1]}
        </span>{' '}
        {curso.brand[2]}
      </div>
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', width: 605 }}>
          <div
            style={{ fontSize: 50, fontWeight: 700, letterSpacing: -1 }}
          >{`Meus horários ${curso.semesterLabel}`}</div>
          <div
            style={{ fontSize: 26, color: C.muted, marginBottom: 20 }}
          >{`${plural(codes.length, 'disciplina', 'disciplinas')} · ${plural(plan.lessonsPerWeek(planned), 'aula', 'aulas')}/semana`}</div>
          {shown.map((c) => (
            <div key={c} style={{ display: 'flex', alignItems: 'center', height: 54 }}>
              <div
                style={{ width: 9, height: 38, borderRadius: 4, background: planColor(planned, c), marginRight: 16 }}
              />
              <div
                style={{
                  width: 580,
                  fontSize: 30,
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {curso.nameOf(c)}
              </div>
            </div>
          ))}
          {shown.length < codes.length && (
            <div
              style={{ fontSize: 28, color: C.muted, marginTop: 8, marginLeft: 25 }}
            >{`+ ${codes.length - shown.length} disciplinas`}</div>
          )}
        </div>
        <div style={{ display: 'flex' }}>
          {DAYS.map((day) => (
            <div key={day} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginLeft: 8 }}>
              <div style={{ fontSize: 24, fontWeight: 700, color: C.muted, marginBottom: 8 }}>{day}</div>
              <div
                style={{
                  display: 'flex',
                  position: 'relative',
                  width: DAY,
                  height: topOf(curso.slots.length - 1) + SLOT,
                }}
              >
                {curso.slots.map(({ index: slot }) => (
                  <div
                    key={slot}
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: topOf(slot) + 2,
                      width: DAY,
                      height: SLOT - 4,
                      borderRadius: 6,
                      background: C.subtle,
                    }}
                  />
                ))}
                {blocks
                  .filter((b) => b.entry.day === day)
                  .map((b) => {
                    const { lane, of } = lanes.get(b.key)!;
                    const w = DAY / of;
                    return (
                      <div
                        key={b.key}
                        style={{
                          position: 'absolute',
                          left: lane * w + (lane ? 2 : 0),
                          top: topOf(b.g0) + 2,
                          width: w - (lane ? 2 : 0),
                          height: topOf(b.g1) - topOf(b.g0) + SLOT - 4,
                          borderRadius: 6,
                          background: clashKeys.has(b.key) ? C.red : planColor(planned, b.code),
                        }}
                      />
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: 'Inter', data: regular, weight: 400 },
        { name: 'Inter', data: bold, weight: 700 },
      ],
      headers: { 'cache-control': 'public, max-age=3600, s-maxage=86400' },
    },
  );
}
