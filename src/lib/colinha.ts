// Colinha: a grade e as escolhidas numa imagem PNG, desenhada no próprio navegador.
// Só entram as escolhidas, nunca as aprovadas nem o boletim: a imagem pode ser compartilhada.
import { LOGO } from './logo.ts';
import { SITE } from './observability.ts';
import regular from '@fontsource/inter/files/inter-latin-400-normal.woff2?url';
import bold from '@fontsource/inter/files/inter-latin-700-normal.woff2?url';
import { C, planColor } from '../theme.ts';
import type { Turno } from '../data/planner.types.ts';
import { BY_CODE, DAYS, META, SHOW_SIGAA, SIGAA_TURNO, SLOTS, analyze, lanesOf, lessonsPerWeek, missingOf, nameOf, scheduleText, sigaaDay, sigaaTimes, type Block, type State } from './planner.ts';

type Weight = 400 | 700;
interface Line { text: string; size: number; weight: Weight; color: string }

export const VIEWS = {
  grid: { label: 'Horários', hint: 'A semana, com professor e sala' },
  unified: { label: 'Horários unificados', hint: 'Matutino e vespertino na mesma tabela' },
  list: { label: 'Lista', hint: 'Cada disciplina, com seus dias' },
  days: { label: 'Dia a dia', hint: 'As aulas de cada dia, em ordem' },
} as const;
export type View = keyof typeof VIEWS;
/** Folha em pé, 3:4, para o celular: largura de desenho e largura da imagem em pixels. */
const RATIO = 3 / 4;
const WIDTH = 390;
const OUT = 1620;
const PAD = 14;
const NAME = 12;
const SMALL = 10;
const LH = 1.25;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** Impede a quebra de linha no meio de um horário ou de uma data. */
const glue = (s: string) => s.replaceAll(' ', '\u00a0');
const roomOf = (e: { room: string }) => e.room.replace(/,(?=\S)/g, ', ');
/** Os dois primeiros nomes de cada docente; "de", "da" e afins não contam. */
const shortTeacher = (s: string) => s.split(' / ').map((t) => t.match(/^\S+(?: (?:D[AEO]S?|DALLA|E)(?= ))*(?: \S+)?/i)?.[0] ?? t).join(' / ');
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

function put(lines: readonly Line[], x: number, y: number, anchor: 'start' | 'middle' | 'end' = 'start'): string {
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

/** Topo com a marca do site, o título e a contagem. A folha muda de largura conforme as disciplinas; a escala compensa, e o topo sai sempre do mesmo tamanho na imagem. */
function heading(W: number, count: string): Piece {
  const k = W / WIDTH;
  const svg =
    `<svg x="0" y="0" width="22" height="22" viewBox="0 0 48 48" color="${C.teal}">${LOGO}</svg>` +
    `<text x="29" y="9" font-size="10.5" font-weight="700" fill="${C.body}">Controle e <tspan text-decoration="line-through">Automação</tspan> de Matrículas</text>` +
    `<text x="29" y="21" font-size="9.5" fill="${C.teal}">${SITE}</text>` +
    box(0, 29, (W - 2 * PAD) / k, 1, C.border) +
    put([{ text: `Meus horários ${META.semesterLabel}`, size: 19, weight: 700, color: C.dark }, { text: count, size: 11, weight: 400, color: C.muted }], 0, 41);
  return { svg: `<g data-heading="" transform="translate(${PAD} ${11 * k}) scale(${k})">${svg}</g>`, h: 98 * k };
}

/** Desenha na largura `W`; `row` é a altura mínima das linhas da grade. Quem chama ajusta os dois até caber. */
function layout(state: State, view: View, W: number, row: number): Piece {
  const full = W - PAD * 2;
  const courses = [...state.planned].map((c) => BY_CODE.get(c)!);
  const colorOf = (code: string) => planColor(state.planned, code);
  const { blocks, clashKeys } = analyze(state.planned);
  // "até" antes de "a partir de", como na grade do câmpus.
  const ordered = [...blocks].sort((a, b) => Number(a.entry.note?.kind === 'apartir') - Number(b.entry.note?.kind === 'apartir'));
  const noted = (b: Block) => nameOf(b.code) + (b.entry.note ? ` (${glue(b.entry.note.label)})` : '');
  const warnings = (code: string, text: Text) => [
    ...(blocks.some((b) => b.code === code && clashKeys.has(b.key)) ? text('Choque de horário', 11, 700, C.red) : []),
    ...(missingOf(state, code).length > 0 ? text(state.waivers.has(code) ? 'Pedir quebra de pré-requisito' : 'Falta pré-requisito', 11, 700, C.amber) : []),
  ];

  /** Nome da disciplina e, embaixo, uma linha por dia (ou por código do SIGAA): quando, horário e sala. */
  const list = (x: number, y: number, w: number, shown = courses): Piece => {
    const left = SHOW_SIGAA ? 112 : 58;
    const inner = w - 28;
    const pad = 9 + (row - 40) / 4;
    const text = within(inner);
    let svg = '';
    let top = y;
    shown.forEach((c, i) => {
      if (i > 0) svg += box(x + 14, top, inner, 1, C.line);
      top += pad;
      const head = [...text(c.name, 16, 700, C.dark), ...(c.hasSchedule ? [] : text(scheduleText(c), 13, 400, C.muted)), ...warnings(c.code, text)];
      svg += put(head, x + 14, top);
      top += heightOf(head) + 3;
      const rows = SHOW_SIGAA
        ? sigaaTimes(c).map((t) => ({ label: t.code, entry: t.entry, note: c.schedule.filter((e) => e.note && e.turno === t.entry.turno && e.s0 === t.entry.s0 && e.s1 === t.entry.s1).map((e) => ` (${glue(`${e.day} ${e.note!.label}`)})`).join('') }))
        : [...c.schedule].sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || a.s0 - b.s0).map((e) => ({ label: e.day as string, entry: e, note: e.note ? ` (${glue(e.note.label)})` : '' }));
      for (const r of rows) {
        const room = wrap(roomOf(r.entry), inner * 0.3, 12, 400, C.muted);
        const hours = wrap(`${r.entry.start}–${r.entry.end}${r.note}`, inner - left - inner * 0.3 - 8, 14, 400, C.body);
        const label = wrap(r.label, left - 8, 22, 700, colorOf(c.code));
        const h = Math.max(heightOf(label), heightOf(hours), heightOf(room)) + 2;
        const mid = (lines: Line[]) => top + (h - heightOf(lines)) / 2;
        svg += put(label, x + 14, mid(label)) + put(hours, x + 14 + left, mid(hours)) + put(room, x + w - 14, mid(room), 'end');
        top += h;
      }
      top += pad;
    });
    return { svg: card(x, y, w, top - y) + svg, h: top - y + 8 };
  };

  /** Agenda: a altura de cada bloco acompanha a duração da aula. */
  const daily = (x: number, y: number, w: number): Piece => {
    const left = 58;
    let svg = '';
    let top = y;
    for (const d of DAYS) {
      const today = ordered.filter((b) => b.entry.day === d).sort((a, b) => a.g0 - b.g0);
      const start = top;
      if (today.length === 0) {
        svg += put([{ text: d, size: 14, weight: 700, color: C.muted }], x, top + 2) + box(x + left, top + 11, w - left - 42, 1, C.line) + put([{ text: 'livre', size: 12, weight: 400, color: C.muted }], x + w - 32, top + 3);
        top += 30;
        continue;
      }
      for (const b of today) {
        const clash = clashKeys.has(b.key);
        const hourW = 50;
        const text = within(w - left - hourW - 22);
        const lines = [...text(noted(b), 15, 700, '#fff'), ...text(roomOf(b.entry) + (clash ? ' · choque de horário' : ''), 11, 400, '#fff')];
        const h = Math.max((b.g1 - b.g0 + 1) * row * 0.42, heightOf(lines) + 10);
        svg += box(x + left, top, w - left, h, clash ? C.red : colorOf(b.code), 8);
        svg += put([{ text: b.entry.start, size: 14, weight: 700, color: '#fff' }, { text: b.entry.end, size: 11, weight: 400, color: '#fff' }], x + left + 10, top + (h - 31) / 2);
        svg += put(lines, x + left + hourW + 12, top + (h - heightOf(lines)) / 2);
        top += h + 4;
      }
      svg += put([{ text: d, size: 24, weight: 700, color: C.dark }], x, start + 2);
      top += 8;
    }
    return { svg, h: top - y };
  };

  /** Dias nas linhas e aulas nas colunas, a partir da aula `off`. Com dois turnos, o segundo continua à direita do primeiro. */
  const table = (turnos: readonly Turno[], off: number, x: number, y: number, w: number): Piece => {
    const both = turnos.length > 1;
    const count = turnos.length * 4;
    const dayW = both ? 30 : 36;
    const [name, small, air] = both ? [10, 8, 18] : [NAME, SMALL, 12]; // letras e folga dos blocos
    const split = both ? 6 : 0; // espaço entre os turnos
    const col = (w - 16 - dayW - split) / count;
    const lanes = lanesOf(ordered);
    const cells = ordered.filter((b) => b.g0 >= off && b.g0 < off + count).map((b) => {
      const cw = col * (b.g1 - b.g0 + 1) - 4;
      const clash = clashKeys.has(b.key);
      const text = within(cw - 12);
      const lines = [
        ...text(both ? shortTeacher(b.entry.teacher) : b.entry.teacher, small, 400, C.body),
        ...text(noted(b), name, 700, clash ? C.red : colorOf(b.code)),
        ...text(roomOf(b.entry), small, 400, C.body),
        ...(clash ? text('choque de horário', small, 700, C.red) : []),
      ];
      return { b, cw, clash, lines, ...lanes.get(b.key)! };
    });
    if (cells.length === 0) return { svg: '', h: 0 };
    const x0 = x + 8 + dayW;
    const colX = (i: number) => x0 + col * i + (i >= 4 ? split : 0);
    let svg = '';
    let top = y + 8;
    if (both) {
      turnos.forEach((t, i) => {
        svg += box(colX(i * 4) + 1, top, col * 4 - 2, 18, C.subtle, 4) + put([{ text: t, size: 11, weight: 700, color: C.dark }], colX(i * 4) + col * 2, top + 2, 'middle');
      });
      top += 22;
    } else svg += put([{ text: turnos[0], size: 9, weight: 700, color: C.muted }], x + 8, top + 2);
    SLOTS.slice(off, off + count).forEach((s, i) => {
      const n = (i % 4) + 1;
      const sigaa = SHOW_SIGAA ? ` · ${SIGAA_TURNO[turnos[Math.floor(i / 4)]]}${n}` : '';
      // Oito colunas são estreitas: início e fim ficam um embaixo do outro.
      const hours = both ? [s.start, s.end] : [`${s.start}–${s.end}`];
      svg += put([{ text: `${n}ª${both ? '' : ' aula'}${sigaa}`, size: 11, weight: 700, color: C.dark }, ...hours.map((text) => ({ text, size: SMALL, weight: 400 as const, color: C.muted }))], colX(i) + col / 2, top, 'middle');
    });
    top += both ? 44 : 32;
    for (const day of DAYS) {
      const today = cells.filter((c) => c.b.entry.day === day);
      const h = Math.max(row, ...today.map((c) => (heightOf(c.lines) + air) * c.of));
      svg += put([{ text: day, size: 13, weight: 700, color: today.length ? C.dark : C.muted }, ...(SHOW_SIGAA ? [{ text: String(sigaaDay(day)), size: SMALL, weight: 400 as const, color: C.muted }] : [])], x + 6 + dayW / 2, top + h / 2 - (SHOW_SIGAA ? 14 : 8), 'middle');
      for (let i = 0; i < count; i++) svg += box(colX(i) + 1, top + 1, col - 2, h - 2, C.page, 4, `stroke="${C.border}"`);
      for (const c of today) {
        const lane = h / c.of;
        const cx = colX(c.b.g0 - off) + 2;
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
    const a = table(['Matutino'], 0, x, y, w);
    const b = table(['Vespertino'], 4, x, y + a.h, w);
    return { svg: a.svg + b.svg, h: a.h + b.h };
  };

  const n = state.planned.size;
  const lessons = lessonsPerWeek(state.planned);
  const top = heading(W, `${n} ${n === 1 ? 'disciplina' : 'disciplinas'} · ${lessons} ${lessons === 1 ? 'aula' : 'aulas'}/semana`);
  let y = top.h;
  let svg = top.svg;
  const add = (p: Piece) => { svg += p.svg; y += p.h; };
  const rest = courses.filter((c) => !c.hasSchedule);
  const untimed = () => {
    const lines = rest.length ? wrap(`Sem horário: ${rest.map((c) => c.name).join(', ')}`, full, 11, 400, C.body) : [];
    add({ svg: put(lines, PAD, y), h: heightOf(lines) });
  };
  if (view === 'days' && blocks.length > 0) {
    add(daily(PAD, y, full));
    untimed();
  } else if (view === 'list' || blocks.length === 0) {
    // Muitas disciplinas numa coluna só deixariam a letra ilegível.
    const half = courses.length > 8 ? Math.ceil(courses.length / 2) : 0;
    const w = (full - 10) / 2;
    const [a, b] = half ? [list(PAD, y, w, courses.slice(0, half)), list(PAD + w + 10, y, w, courses.slice(half))] : [list(PAD, y, full), { svg: '', h: 0 }];
    add({ svg: a.svg + b.svg, h: Math.max(a.h, b.h) });
  } else {
    add(view === 'unified' ? table(['Matutino', 'Vespertino'], 0, PAD, y, full) : grid(PAD, y, full));
    untimed();
  }
  return { svg, h: y };
}

export function drawColinha(state: State, view: View): string {
  const FOOT = 40;
  let W = WIDTH;
  let row = 40;
  const room = () => W / RATIO - FOOT * (W / WIDTH);
  // Muita coisa: alarga a folha (a letra diminui na imagem). Sobrou espaço: a grade cresce para ocupar.
  let page = layout(state, view, W, row);
  while (page.h > room() && W < WIDTH * 5) page = layout(state, view, (W *= 1.04), row);
  // Poucas disciplinas: estreita a folha, e a letra cresce na imagem.
  if (view === 'list' || view === 'days')
    while (W > WIDTH * 0.75) {
      const next = layout(state, view, W / 1.04, row);
      if (next.h > (W / 1.04) / RATIO - FOOT * (W / 1.04 / WIDTH)) break;
      page = next;
      W /= 1.04;
    }
  for (;;) {
    const next = layout(state, view, W, row + 4);
    if (next.h > room() || row > (view === 'grid' ? 110 : 200)) break;
    page = next;
    row += 4;
  }
  const H = W / RATIO;
  const k = W / WIDTH; // rodapé sempre do mesmo tamanho na imagem, como o topo
  const foot: Line[] = [
    ...(!SHOW_SIGAA || view === 'days' ? [] : [{ text: '2 a 6: segunda a sexta · M: manhã · T: tarde · 1 a 4: aulas', size: SMALL, weight: 400 as const, color: C.muted }]),
    { text: 'Confira no SIGAA antes de confirmar', size: SMALL, weight: 400, color: C.muted },
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Inter, sans-serif">${box(0, 0, W, H, C.page)}${page.svg}<g transform="translate(${PAD} ${H - (10 + heightOf(foot)) * k}) scale(${k})">${put(foot, 0, 0)}</g></svg>`;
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
export async function colinhaPng(state: State, view: View): Promise<Blob> {
  await Promise.all([400, 700].map((w) => document.fonts.load(`${w} 16px Inter`))); // as medidas dependem dela
  const faces = await Promise.all(([[400, regular], [700, bold]] as const).map(async ([w, url]) => `@font-face{font-family:Inter;font-weight:${w};src:url(${await dataUrl(url)})}`));
  const svg = drawColinha(state, view).replace(/ width="[^"]*" height="[^"]*"/, ` width="${OUT}" height="${OUT / RATIO}"`);
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('>', `><style>${faces.join('')}</style>`));
  await img.decode();
  const canvas = Object.assign(document.createElement('canvas'), { width: OUT, height: OUT / RATIO });
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('PNG não gerado'))), 'image/png'));
}
