// Colinha: a grade e as escolhidas numa imagem PNG, desenhada no próprio navegador.
// Só entram as escolhidas, nunca as aprovadas nem o boletim: a imagem pode ser compartilhada.
import regular from '@fontsource/inter/files/inter-latin-400-normal.woff2?url';
import bold from '@fontsource/inter/files/inter-latin-700-normal.woff2?url';
import { C, planColor } from '../theme.ts';
import type { Turno } from '../data/planner.types.ts';
import { BY_CODE, DAYS, META, SIGAA_TURNO, SLOTS, analyze, lanesOf, lessonsPerWeek, missingOf, nameOf, scheduleText, sigaaCode, sigaaDay, sigaaTimes, type Block, type State } from './planner.ts';

type Weight = 400 | 700;
interface Line { text: string; size: number; weight: Weight; color: string }

export const VIEWS = {
  grid: { label: 'Grade', hint: 'A semana, com professor e sala' },
  sigaa: { label: 'Códigos do SIGAA', hint: 'Horário como aparece na matrícula' },
  list: { label: 'Lista', hint: 'As escolhidas, com dias e horários' },
  days: { label: 'Dia a dia', hint: 'As aulas de cada dia, em ordem' },
  all: { label: 'Grade e lista', hint: 'Tudo junto, com letra menor' },
} as const;
export type View = keyof typeof VIEWS;
/** Proporção fixa: em pé (3:4) para o celular, deitada (4:3) para o computador. */
export type Shape = 'phone' | 'computer';
const SHAPES = { phone: { ratio: 3 / 4, min: 390, out: 1620 }, computer: { ratio: 4 / 3, min: 640, out: 2160 } };
const PAD = 14;
const NAME = 12;
const SMALL = 10;
const LONG = { Seg: 'segunda', Ter: 'terça', Qua: 'quarta', Qui: 'quinta', Sex: 'sexta' } as const;
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const LH = 1.25;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** Impede a quebra de linha no meio de um horário ou de uma data. */
const glue = (s: string) => s.replaceAll(' ', '\u00a0');
const heightOf = (lines: readonly Line[]) => lines.reduce((h, l) => h + l.size * LH, 0);

let measure: CanvasRenderingContext2D | null = null;
function widthOf(text: string, size: number, weight: Weight): number {
  measure ??= document.createElement('canvas').getContext('2d')!;
  measure.font = `${weight} ${size}px Inter, sans-serif`;
  return measure.measureText(text).width;
}

/** Quebra nos espaços e depois de "/" e ","; uma palavra maior que a linha diminui a letra em vez de ser cortada. */
function wrap(text: string, max: number, size: number, weight: Weight, color: string): Line[] {
  const words = text.replace(/,(?=\S)/g, ',\u200b').split(/ |(?<=\u200b)/);
  const fit = Math.min(1, ...words.map((w) => max / widthOf(w, size, weight)));
  const s = Math.floor(size * fit * 10) / 10;
  const out: string[] = [];
  for (const w of words) {
    const last = out.at(-1);
    const joined = last?.endsWith('\u200b') ? last + w : `${last} ${w}`;
    if (last !== undefined && widthOf(joined, s, weight) <= max) out[out.length - 1] = joined;
    else out.push(w);
  }
  return out.map((t) => ({ text: t.replaceAll('\u200b', ''), size: s, weight, color }));
}

function put(lines: readonly Line[], x: number, y: number, anchor: 'start' | 'middle' = 'start'): string {
  let top = y;
  return lines
    .map((l) => {
      const base = top + l.size * 0.98;
      top += l.size * LH;
      return `<text x="${x}" y="${base.toFixed(1)}" font-size="${l.size}" font-weight="${l.weight}" fill="${l.color}" text-anchor="${anchor}">${esc(l.text)}</text>`;
    })
    .join('');
}

const box = (x: number, y: number, w: number, h: number, fill: string, r = 0, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
/** Faixa colorida à esquerda, com os cantos arredondados só desse lado. */
const bar = (x: number, y: number, h: number, color: string) => `<path d="M${x + 4} ${y}v${h}a4 6 0 0 1-4-6V${y + 6}a4 6 0 0 1 4-6z" fill="${color}"/>`;
const card = (x: number, y: number, w: number, h: number) => box(x, y + 1.5, w, h, '#1A202C', 10, 'fill-opacity=".1"') + box(x, y, w, h, '#fff', 10);

interface Piece { svg: string; h: number }
type Text = (t: string, size: number, weight: Weight, color: string) => Line[];
const within = (w: number): Text => (t, size, weight, color) => wrap(t, w, size, weight, color);

/** Desenha na largura `W`; `row` é a altura mínima das linhas da grade. Quem chama ajusta os dois até caber. */
function layout(state: State, view: View, shape: Shape, W: number, row: number): Piece {
  const full = W - PAD * 2;
  const wide = shape === 'computer';
  const courses = [...state.planned].map((c) => BY_CODE.get(c)!);
  const colorOf = (code: string) => planColor(state.planned, code);
  const { blocks, clashKeys } = analyze(state.planned);
  // "até" antes de "a partir de", como na grade do câmpus.
  const ordered = [...blocks].sort((a, b) => Number(a.entry.note?.kind === 'apartir') - Number(b.entry.note?.kind === 'apartir'));
  const noted = (b: Block) => nameOf(b.code) + (b.entry.note ? ` (${glue(b.entry.note.label)})` : '');
  const warnings = (code: string, text: Text) => [
    ...(blocks.some((b) => b.code === code && clashKeys.has(b.key)) ? text('Choque de horário', 11, 700, C.red) : []),
    ...(missingOf(state, code).length > 0 ? text('Falta pré-requisito', 11, 700, C.amber) : []),
  ];

  /** Cartões em `cols` colunas, cada um na mais curta. */
  const cards = (x: number, y: number, w: number, cols: number, items: { color: string; lines: (text: Text) => Line[] }[]): Piece => {
    const cw = (w - 8 * (cols - 1)) / cols;
    const ends = Array<number>(cols).fill(0);
    let svg = '';
    for (const it of items) {
      const k = ends.indexOf(Math.min(...ends));
      const lines = it.lines(within(cw - 26));
      const h = heightOf(lines) + 16;
      const cx = x + k * (cw + 8);
      svg += box(cx, y + ends[k], cw, h, '#fff', 8, `stroke="${C.border}"`) + bar(cx, y + ends[k], h, it.color) + put(lines, cx + 14, y + ends[k] + 8);
      ends[k] += h + 8;
    }
    return { svg, h: Math.max(...ends) };
  };

  const list = (x: number, y: number, w: number, cols: number) =>
    cards(x, y, w, cols, courses.map((c) => ({
      color: colorOf(c.code),
      lines: (text) => [
        ...text(c.name, 14, 700, C.dark),
        ...(c.hasSchedule ? text(sigaaCode(c), 12, 700, colorOf(c.code)) : []),
        ...text(scheduleText(c).split(' · ').map(glue).join(' · '), 12, 400, C.muted),
        ...warnings(c.code, text),
      ],
    })));

  const sigaa = (x: number, y: number, w: number, cols: number) =>
    cards(x, y, w, cols, courses.map((c) => ({
      color: colorOf(c.code),
      lines: (text) => [
        ...text(c.name, 13, 700, C.dark),
        ...(c.hasSchedule ? [] : text(scheduleText(c), 12, 400, C.muted)),
        ...sigaaTimes(c).flatMap((t) => {
          const same = c.schedule.filter((e) => e.turno === t.entry.turno && e.s0 === t.entry.s0 && e.s1 === t.entry.s1);
          const days = t.days.map((d) => LONG[d] + (same.find((e) => e.day === d)?.note ? ` (${same.find((e) => e.day === d)!.note!.label})` : ''));
          return [
            ...text(t.code, 20, 700, colorOf(c.code)),
            ...text(`${cap(days.join(' e '))}, das ${t.entry.start} às ${t.entry.end}`, 12, 400, C.body),
            ...text([...new Set(same.map((e) => e.room))].join(' · '), 11, 400, C.muted),
          ];
        }),
        ...warnings(c.code, text),
      ],
    })));

  const daily = (x: number, y: number, w: number, cols: number) =>
    cards(x, y, w, cols, DAYS.map((d) => {
      const today = ordered.filter((b) => b.entry.day === d).sort((a, b) => a.g0 - b.g0);
      return {
        color: today.length ? C.teal : C.line,
        lines: (text) => [
          ...text(cap(LONG[d]), 14, 700, today.length ? C.dark : C.muted),
          ...(today.length ? [] : text('livre', 12, 400, C.muted)),
          ...today.flatMap((b) => [
            ...text(`${b.entry.start}–${b.entry.end} ${noted(b)}`, 13, 700, clashKeys.has(b.key) ? C.red : colorOf(b.code)),
            ...text(b.entry.room + (clashKeys.has(b.key) ? ' · choque de horário' : ''), 11, 400, C.muted),
          ]),
        ],
      };
    }));

  const table = (turno: Turno, off: number, x: number, y: number, w: number): Piece => {
    const dayW = 36;
    const col = (w - 16 - dayW) / 4;
    const lanes = lanesOf(ordered);
    const cells = ordered.filter((b) => b.g0 >= off && b.g0 < off + 4).map((b) => {
      const cw = col * (b.g1 - b.g0 + 1) - 4;
      const clash = clashKeys.has(b.key);
      const text = within(cw - 12);
      const lines = [
        ...text(b.entry.teacher, SMALL, 400, C.body),
        ...text(noted(b), NAME, 700, clash ? C.red : colorOf(b.code)),
        ...text(b.entry.room, SMALL, 400, C.body),
        ...(clash ? text('choque de horário', SMALL, 700, C.red) : []),
      ];
      return { b, cw, clash, lines, ...lanes.get(b.key)! };
    });
    if (cells.length === 0) return { svg: '', h: 0 };
    const x0 = x + 8 + dayW;
    let svg = '';
    let top = y + 8;
    svg += put([{ text: turno, size: 9, weight: 700, color: C.muted }], x + 8, top + 2);
    SLOTS.slice(off, off + 4).forEach((s, i) => {
      svg += put([{ text: `${i + 1}ª aula · ${SIGAA_TURNO[turno]}${i + 1}`, size: 11, weight: 700, color: C.dark }, { text: `${s.start}–${s.end}`, size: SMALL, weight: 400, color: C.muted }], x0 + col * (i + 0.5), top, 'middle');
    });
    top += 32;
    for (const day of DAYS) {
      const today = cells.filter((c) => c.b.entry.day === day);
      const h = Math.max(row, ...today.map((c) => (heightOf(c.lines) + 12) * c.of));
      svg += put([{ text: day, size: 13, weight: 700, color: today.length ? C.dark : C.muted }, { text: String(sigaaDay(day)), size: SMALL, weight: 400, color: C.muted }], x + 6 + dayW / 2, top + h / 2 - 14, 'middle');
      for (let i = 0; i < 4; i++) svg += box(x0 + col * i + 1, top + 1, col - 2, h - 2, C.page, 4, `stroke="${C.border}"`);
      for (const c of today) {
        const lane = h / c.of;
        const cx = x0 + col * (c.b.g0 - off) + 2;
        const cy = top + lane * c.lane + 2;
        svg += box(cx, cy, c.cw, lane - 4, '#fff', 6) + box(cx, cy, c.cw, lane - 4, c.clash ? C.red : colorOf(c.b.code), 6, 'fill-opacity=".14"') + bar(cx, cy, lane - 4, colorOf(c.b.code));
        svg += put(c.lines, cx + c.cw / 2 + 2, cy + (lane - 4 - heightOf(c.lines)) / 2, 'middle');
      }
      top += h;
    }
    const h = top - y + 8;
    return { svg: card(x, y, w, h) + svg, h: h + 10 };
  };
  const grid = (x: number, y: number, w: number): Piece => {
    const a = table('Matutino', 0, x, y, w);
    const b = table('Vespertino', 4, x, y + a.h, w);
    return { svg: a.svg + b.svg, h: a.h + b.h };
  };

  const n = state.planned.size;
  const lessons = lessonsPerWeek(state.planned);
  let y = PAD;
  let svg = put([{ text: `Minha grade ${META.semesterLabel}`, size: 19, weight: 700, color: C.dark }, { text: `${n} ${n === 1 ? 'disciplina' : 'disciplinas'} · ${lessons} ${lessons === 1 ? 'aula' : 'aulas'}/semana`, size: 11, weight: 400, color: C.muted }], PAD, y);
  y += 46;
  const cols = Math.max(1, Math.floor(full / 290));
  const add = (p: Piece) => { svg += p.svg; y += p.h; };
  if (view === 'sigaa') add(sigaa(PAD, y, full, cols));
  else if (view === 'days') add(daily(PAD, y, full, cols));
  else if (view === 'list' || blocks.length === 0) add(list(PAD, y, full, cols));
  else if (view === 'grid') {
    add(grid(PAD, y, full));
    const rest = courses.filter((c) => !c.hasSchedule);
    if (rest.length) add({ svg: put(wrap(`Sem horário: ${rest.map((c) => c.name).join(', ')}`, full, 11, 400, C.body), PAD, y), h: heightOf(wrap(`Sem horário: ${rest.map((c) => c.name).join(', ')}`, full, 11, 400, C.body)) + 6 });
  } else if (wide) {
    const side = Math.max(210, full * 0.28);
    const a = grid(PAD, y, full - side - 12);
    const b = list(PAD + full - side, y, side, 1);
    add({ svg: a.svg + b.svg, h: Math.max(a.h, b.h) });
  } else {
    add(grid(PAD, y, full));
    add(list(PAD, y, full, Math.max(2, cols)));
  }
  return { svg, h: y };
}

export function drawColinha(state: State, view: View, shape: Shape): string {
  const { ratio, min } = SHAPES[shape];
  const FOOT = 40;
  let W = min;
  let row = 40;
  const room = () => W / ratio - FOOT;
  // Muita coisa: alarga a folha (a letra diminui na imagem). Sobrou espaço: a grade cresce para ocupar.
  let page = layout(state, view, shape, W, row);
  while (page.h > room() && W < min * 5) page = layout(state, view, shape, (W *= 1.04), row);
  if (view === 'grid' || view === 'all')
    for (;;) {
      const next = layout(state, view, shape, W, row + 4);
      if (next.h > room() || row > 110) break;
      page = next;
      row += 4;
    }
  const H = W / ratio;
  const foot: Line[] = [
    ...(view === 'days' ? [] : [{ text: '2 a 6: segunda a sexta · M: manhã · T: tarde · 1 a 4: aulas', size: SMALL, weight: 400 as const, color: C.muted }]),
    { text: 'Confira no SIGAA antes de confirmar', size: SMALL, weight: 400, color: C.muted },
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Inter, sans-serif">${box(0, 0, W, H, C.page)}${page.svg}${put(foot, PAD, H - 10 - heightOf(foot))}</svg>`;
}

const cache = new Map<string, Promise<string>>();
const dataUrl = (url: string) => cache.get(url) ?? cache.set(url, readUrl(url)).get(url)!;
async function readUrl(url: string): Promise<string> {
  const blob = await (await fetch(url)).blob();
  return new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(r.result as string);
    r.onerror = () => no(r.error);
    r.readAsDataURL(blob);
  });
}

/** A fonte vai embutida: um SVG usado como imagem não enxerga as da página. */
export async function colinhaPng(state: State, view: View, shape: Shape): Promise<Blob> {
  await Promise.all([400, 700].map((w) => document.fonts.load(`${w} 16px Inter`))); // as medidas dependem dela
  const faces = await Promise.all(([[400, regular], [700, bold]] as const).map(async ([w, url]) => `@font-face{font-family:Inter;font-weight:${w};src:url(${await dataUrl(url)})}`));
  const { out, ratio } = SHAPES[shape];
  const svg = drawColinha(state, view, shape).replace(/ width="[^"]*" height="[^"]*"/, ` width="${out}" height="${out / ratio}"`);
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('>', `><style>${faces.join('')}</style>`));
  await img.decode();
  const canvas = Object.assign(document.createElement('canvas'), { width: out, height: out / ratio });
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('PNG não gerado'))), 'image/png'));
}
