// Texto de PDFs gerados por "Imprimir → Salvar como PDF" do navegador, sem biblioteca.
// Limites: não lê PDF protegido por senha nem digitalizado (imagem).

interface Obj {
  head: string;
  body?: Uint8Array<ArrayBuffer>;
}
interface Font {
  bytes: number;
  map: Map<number, string>;
}

/** Um caractere por byte. TextDecoder('latin1') não serve: é windows-1252 e troca 0x80–0x9F. */
function latin1(b: Uint8Array): string {
  let out = '';
  for (let i = 0; i < b.length; i += 8192) out += String.fromCharCode(...b.subarray(i, i + 8192));
  return out;
}

async function inflate(data: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function streamText(o: Obj | undefined): Promise<string> {
  if (!o?.body) return '';
  if (!/\/Filter/.test(o.head)) return latin1(o.body);
  if (!/\/Filter\s*\[?\s*\/FlateDecode\s*\]?\s*(\/(?!\w*Decode\b)|>>|$)/.test(o.head)) return '';
  return latin1(await inflate(o.body));
}

async function readObjects(file: Uint8Array<ArrayBuffer>): Promise<Map<number, Obj>> {
  const raw = latin1(file);
  const objs = new Map<number, Obj>();
  const re = /(\d+)\s+\d+\s+obj\b/g;
  for (let m = re.exec(raw); m; m = re.exec(raw)) {
    const start = re.lastIndex;
    const end = raw.indexOf('endobj', start);
    const s = /stream\r?\n/g;
    s.lastIndex = start;
    const at = s.exec(raw);
    if (!at || (end !== -1 && at.index > end)) {
      objs.set(+m[1], { head: raw.slice(start, end === -1 ? undefined : end) });
      re.lastIndex = end === -1 ? raw.length : end;
      continue;
    }
    const head = raw.slice(start, at.index);
    const len = /\/Length\s+(\d+)(\s+\d+\s+R)?/.exec(head);
    const size = len?.[2] ? new RegExp(`(?:^|\\s)${len[1]}\\s+\\d+\\s+obj\\s*(\\d+)`).exec(raw)?.[1] : len?.[1];
    let stop = s.lastIndex + Number(size ?? NaN);
    if (!/^\s*endstream/.test(raw.slice(stop, stop + 12))) {
      stop = raw.indexOf('endstream', s.lastIndex);
      if (stop === -1) break;
      if (raw[stop - 1] === '\n') stop--;
      if (raw[stop - 1] === '\r') stop--;
    }
    objs.set(+m[1], { head, body: file.slice(s.lastIndex, stop) });
    re.lastIndex = stop;
  }
  // Objetos guardados dentro de fluxos compactados (PDF 1.5+).
  for (const o of [...objs.values()]) {
    if (!/\/Type\s*\/ObjStm/.test(o.head)) continue;
    const text = await streamText(o);
    const first = Number(/\/First\s+(\d+)/.exec(o.head)?.[1] ?? 0);
    const index = (text.slice(0, first).match(/\d+/g) ?? []).map(Number);
    for (let i = 0; i + 1 < index.length; i += 2)
      objs.set(index[i], {
        head: text.slice(first + index[i + 1], i + 3 < index.length ? first + index[i + 3] : undefined),
      });
  }
  return objs;
}

/** Valor de `/key`: dicionário embutido ou o objeto para onde ele aponta. */
function dictOf(objs: Map<number, Obj>, head: string, key: string): string {
  const m = new RegExp(`/${key}\\s*(?:(\\d+)\\s+\\d+\\s+R|(?=<<))`).exec(head);
  if (!m) return '';
  if (m[1]) return objs.get(+m[1])?.head ?? '';
  const start = m.index + m[0].length;
  const marks = /<<|>>/g;
  marks.lastIndex = start;
  let depth = 0;
  for (let x = marks.exec(head); x; x = marks.exec(head)) {
    depth += x[0] === '<<' ? 1 : -1;
    if (!depth) return head.slice(start, marks.lastIndex);
  }
  return head.slice(start);
}

const utf16 = (hex: string) => String.fromCharCode(...(hex.match(/.{4}/g) ?? []).map((h) => parseInt(h, 16)));

/** Tabela ToUnicode: código do glifo → letra. */
function parseCMap(cmap: string): Font {
  const map = new Map<number, string>();
  const clean = (h: string) => h.replace(/\s/g, '');
  for (const [, body] of cmap.matchAll(/beginbfchar([\s\S]*?)endbfchar/g))
    for (const [, from, to] of body.matchAll(/<([^>]+)>\s*<([^>]*)>/g))
      map.set(parseInt(clean(from), 16), utf16(clean(to)));
  for (const [, body] of cmap.matchAll(/beginbfrange([\s\S]*?)endbfrange/g))
    for (const [, a, b, to, list] of body.matchAll(/<([^>]+)>\s*<([^>]+)>\s*(?:<([^>]*)>|\[([^\]]*)\])/g)) {
      const lo = parseInt(clean(a), 16);
      const hi = Math.min(parseInt(clean(b), 16), lo + 0xffff);
      const items = list?.match(/<[^>]*>/g)?.map((x) => utf16(clean(x.slice(1, -1))));
      const base = to === undefined ? '' : utf16(clean(to));
      for (let c = lo; c <= hi; c++)
        map.set(
          c,
          items
            ? (items[c - lo] ?? '')
            : base.slice(0, -1) + String.fromCharCode(base.charCodeAt(base.length - 1) + c - lo),
        );
    }
  const width = /begincodespacerange\s*<([^>]+)>/.exec(cmap);
  return { bytes: width ? clean(width[1]).length / 2 : 2, map };
}

const ESCAPES: Record<string, string> = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' };
function unescape(s: string): string {
  return s.replace(/\\(?:([0-7]{1,3})|\r?\n|([\s\S]))/g, (_, oct?: string, ch?: string) =>
    oct ? String.fromCharCode(parseInt(oct, 8) & 255) : ch ? (ESCAPES[ch] ?? ch) : '',
  );
}

function decode(token: string, font: Font | undefined): string {
  const hex = token.slice(1, -1).replace(/\s/g, '');
  const raw =
    token[0] === '('
      ? unescape(token.slice(1, -1))
      : (hex.match(/..?/g) ?? []).map((h) => String.fromCharCode(parseInt(h.padEnd(2, '0'), 16))).join('');
  if (!font) return raw;
  let out = '';
  for (let i = 0; i + font.bytes <= raw.length; i += font.bytes) {
    let code = 0;
    for (let j = 0; j < font.bytes; j++) code = code * 256 + raw.charCodeAt(i + j);
    out += font.map.get(code) ?? '';
  }
  return out;
}

const STRING = String.raw`\((?:\\[\s\S]|[^\\()]|\((?:\\[\s\S]|[^\\()])*\))*\)|<[0-9A-Fa-f\s]*>`;
const TOKENS = new RegExp(String.raw`${STRING}|\/[^\s/<>\[\]()]+|-?\d*\.?\d+|[A-Za-z'"*]+|[\[\]]`, 'g');

/** Texto na ordem em que a página foi desenhada; cada trecho posicionado vira uma palavra à parte. */
function pageText(content: string, fonts: Map<string, Font>): string {
  let out = '';
  let font: Font | undefined;
  let name = '';
  let y = 0;
  let args: string[] = [];
  const show = (tokens: string[]) => {
    for (const t of tokens) {
      if (t[0] === '(' || t[0] === '<') out += decode(t, font);
      else if (Number(t) < -250) out += ' ';
    }
  };
  for (const [t] of content.matchAll(TOKENS)) {
    if (/^[A-Za-z'"]/.test(t)) {
      if (t === 'Tf') font = fonts.get(name);
      else if (t === 'BT' || t === 'T*') out += ' ';
      else if (t === 'Td' || t === 'TD') {
        if (Number(args.at(-1))) out += ' ';
      } else if (t === 'Tm') {
        if (Number(args.at(-1)) !== y) out += ' ';
        y = Number(args.at(-1));
      } else if (t === 'Tj' || t === 'TJ') show(args);
      else if (t === "'" || t === '"') {
        out += ' ';
        show(args.slice(-1));
      }
      args = [];
    } else {
      if (t[0] === '/') name = t.slice(1);
      args.push(t);
    }
  }
  return out;
}

export async function pdfText(file: Uint8Array<ArrayBuffer>): Promise<string> {
  const objs = await readObjects(file);
  const pages = [...objs.values()].filter((o) => /\/Type\s*\/Page\b/.test(o.head));
  const parsed = new Map<number, Font>();
  const out: string[] = [];
  for (const page of pages) {
    let owner = page.head;
    for (let up = 0; up < 8 && !/\/Resources/.test(owner); up++) owner = dictOf(objs, owner, 'Parent');
    const fonts = new Map<string, Font>();
    for (const [, name, id] of dictOf(objs, dictOf(objs, owner, 'Resources'), 'Font').matchAll(
      /\/([^\s/<>]+)\s+(\d+)\s+\d+\s+R/g,
    )) {
      const ref = /\/ToUnicode\s+(\d+)/.exec(objs.get(+id)?.head ?? '');
      if (!ref) continue;
      if (!parsed.has(+ref[1])) parsed.set(+ref[1], parseCMap(await streamText(objs.get(+ref[1]))));
      fonts.set(name, parsed.get(+ref[1])!);
    }
    const contents = /\/Contents\s*(?:\[([^\]]*)\]|(\d+)\s+\d+\s+R)/.exec(page.head);
    // A referência pode levar ao texto ou a uma lista de blocos (Android).
    const target = objs.get(Number(contents?.[2]));
    const refs = contents?.[1] ?? (target && !target.body ? target.head : `${contents?.[2]} 0 R`);
    let content = '';
    for (const [, id] of refs.matchAll(/(\d+)\s+\d+\s+R/g)) content += `${await streamText(objs.get(+id))}\n`;
    out.push(pageText(content, fonts));
  }
  return out.join('\n');
}
