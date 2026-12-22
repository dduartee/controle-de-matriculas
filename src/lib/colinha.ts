// Colinha: a grade e as escolhidas numa imagem PNG, desenhada no próprio navegador.
// Só entram as escolhidas, nunca as aprovadas nem o boletim: a imagem pode ser compartilhada.
import regular from '@fontsource/inter/files/inter-latin-400-normal.woff2?url';
import bold from '@fontsource/inter/files/inter-latin-700-normal.woff2?url';
import { C, planColor } from '../theme.ts';
import { BY_CODE, DAYS, META, SLOTS, analyze, lanesOf, lessonsPerWeek, missingOf, nameOf, scheduleText, type Block, type State } from './planner.ts';

type Weight = 400 | 700;
interface Line { text: string; size: number; weight: Weight; color: string }

/** `narrow` cabe em tela de celular, com as escolhidas embaixo; `wide` as põe ao lado. */
export type ColinhaSize = 'narrow' | 'wide';
const SIZES = {
  narrow: { width: 390, pad: 12, table: 366, day: 34, side: 366, name: 12, small: 10 },
  wide: { width: 1120, pad: 24, table: 736, day: 56, side: 320, name: 14, small: 11 },
};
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

export function drawColinha(state: State, size: ColinhaSize): string {
  const L = SIZES[size];
  const { blocks, clashKeys } = analyze(state.planned);
  // "até" antes de "a partir de", como na grade do câmpus.
  const ordered = [...blocks].sort((a, b) => Number(a.entry.note?.kind === 'apartir') - Number(b.entry.note?.kind === 'apartir'));
  const lanes = lanesOf(ordered);
  const inner = L.table - 16;
  const col = (inner - L.day) / 4;

  const cell = (b: Block) => {
    const w = col * (b.g1 - b.g0 + 1) - 4;
    const clash = clashKeys.has(b.key);
    const color = clash ? C.red : planColor(state.planned, b.code);
    const text = (t: string, s: number, weight: Weight, c: string) => wrap(t, w - 12, s, weight, c);
    const lines = [
      ...text(b.entry.teacher, L.small, 400, C.body),
      ...text(nameOf(b.code) + (b.entry.note ? ` (${glue(b.entry.note.label)})` : ''), L.name, 700, color),
      ...text(b.entry.room, L.small, 400, C.body),
      ...(clash ? text('choque de horário', L.small, 700, C.red) : []),
    ];
    return { b, w, color, clash, lines, need: heightOf(lines) + 10, ...lanes.get(b.key)! };
  };

  const table = (turno: string, off: number, x: number, y: number) => {
    const cells = ordered.filter((b) => b.g0 >= off && b.g0 < off + 4).map(cell);
    if (cells.length === 0) return { svg: '', h: 0 };
    const x0 = x + 8 + L.day;
    let svg = put([{ text: turno, size: L.name + 1, weight: 700, color: C.dark }], x + 12, y + 10);
    let top = y + 34;
    SLOTS.slice(off, off + 4).forEach((s, i) => {
      const head: Line[] = [{ text: `${i + 1}ª aula`, size: L.name, weight: 700, color: C.dark }, { text: `${s.start}–${s.end}`, size: L.small, weight: 400, color: C.muted }];
      svg += put(head, x0 + col * (i + 0.5), top, 'middle');
    });
    top += 34;
    for (const day of DAYS) {
      const row = cells.filter((c) => c.b.entry.day === day);
      const h = Math.max(size === 'wide' ? 52 : 38, ...row.map((c) => (c.need + 4) * c.of));
      svg += put([{ text: day, size: L.name + 1, weight: 700, color: row.length ? C.dark : C.muted }], x + 8 + L.day / 2, top + h / 2 - 8, 'middle');
      for (let i = 0; i < 4; i++) svg += box(x0 + col * i + 1, top + 1, col - 2, h - 2, C.page, 4, `stroke="${C.border}"`);
      for (const c of row) {
        const lane = h / c.of;
        const cx = x0 + col * (c.b.g0 - off) + 2;
        const cy = top + lane * c.lane + 2;
        const ch = lane - 4;
        svg += box(cx, cy, c.w, ch, '#fff', 6) + box(cx, cy, c.w, ch, c.color, 6, 'fill-opacity=".14"') + bar(cx, cy, ch, planColor(state.planned, c.b.code));
        svg += put(c.lines, cx + c.w / 2 + 2, cy + (ch - heightOf(c.lines)) / 2, 'middle');
      }
      top += h;
    }
    const h = top - y + 8;
    return { svg: card(x, y, L.table, h) + svg, h };
  };

  const chosen = (x: number, y: number) => {
    let svg = put([{ text: 'Escolhidas', size: 16, weight: 700, color: C.dark }], x + 14, y + 12);
    let top = y + 42;
    for (const code of state.planned) {
      const clash = blocks.some((b) => b.code === code && clashKeys.has(b.key));
      const w = L.side - 28;
      const text = (t: string, s: number, weight: Weight, c: string) => wrap(t, w - 26, s, weight, c);
      const lines = [
        ...text(nameOf(code), 14, 700, C.dark),
        ...text(scheduleText(BY_CODE.get(code)!).split(' · ').map(glue).join(' · '), 12, 400, C.muted),
        ...(clash ? text('Choque de horário', 12, 700, C.red) : []),
        ...(missingOf(state, code).length > 0 ? text('Falta pré-requisito', 12, 700, C.amber) : []),
      ];
      const h = heightOf(lines) + 18;
      svg += box(x + 14, top, w, h, '#fff', 8, `stroke="${C.border}"`) + bar(x + 14, top, h, planColor(state.planned, code)) + put(lines, x + 28, top + 9);
      top += h + 8;
    }
    const h = top - y + 6;
    return { svg: card(x, y, L.side, h) + svg, h };
  };

  const n = state.planned.size;
  const lessons = lessonsPerWeek(state.planned);
  let body = put(
    [
      { text: `Minha grade ${META.semesterLabel}`, size: size === 'wide' ? 24 : 20, weight: 700, color: C.dark },
      { text: `${n} ${n === 1 ? 'disciplina' : 'disciplinas'} · ${lessons} ${lessons === 1 ? 'aula' : 'aulas'}/semana`, size: 12, weight: 400, color: C.muted },
    ],
    L.pad + 2,
    L.pad
  );
  const start = L.pad + (size === 'wide' ? 58 : 52);
  let y = start;
  for (const [turno, off] of [['Matutino', 0], ['Vespertino', 4]] as const) {
    const t = table(turno, off, L.pad, y);
    body += t.svg;
    if (t.h) y += t.h + 12;
  }
  // Sem nenhum horário não há grade ao lado da qual ficar.
  const side = chosen(size === 'wide' && blocks.length > 0 ? L.pad + L.table + 16 : L.pad, size === 'wide' ? start : y);
  body += side.svg;
  y = Math.max(y, (size === 'wide' ? start : y) + side.h + 12);
  body += put([{ text: 'Confira no SIGAA antes de confirmar', size: 11, weight: 400, color: C.muted }], L.pad + 2, y);
  const height = Math.ceil(y + 14 + L.pad);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${L.width}" height="${height}" viewBox="0 0 ${L.width} ${height}" font-family="Inter, sans-serif">${box(0, 0, L.width, height, C.page)}${body}</svg>`;
}

async function dataUrl(url: string): Promise<string> {
  const blob = await (await fetch(url)).blob();
  return new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(r.result as string);
    r.onerror = () => no(r.error);
    r.readAsDataURL(blob);
  });
}

/** PNG com o triplo da resolução. A fonte vai embutida: um SVG usado como imagem não enxerga as da página. */
export async function colinhaPng(state: State, size: ColinhaSize): Promise<Blob> {
  await Promise.all([400, 700].map((w) => document.fonts.load(`${w} 16px Inter`))); // as medidas dependem dela
  const faces = await Promise.all(([[400, regular], [700, bold]] as const).map(async ([w, url]) => `@font-face{font-family:Inter;font-weight:${w};src:url(${await dataUrl(url)})}`));
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(drawColinha(state, size).replace('>', `><style>${faces.join('')}</style>`));
  await img.decode();
  const scale = size === 'wide' ? 2 : 3;
  const canvas = Object.assign(document.createElement('canvas'), { width: img.width * scale, height: img.height * scale });
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('PNG não gerado'))), 'image/png'));
}
