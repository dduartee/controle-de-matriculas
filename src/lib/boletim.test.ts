// Rodar: npm test (dados fictícios; não colocar boletim de ninguém aqui)
import { expect, test } from 'vitest';
import eca from '../campi/chapeco/eca/index.ts';
import { BoletimSigaa } from './boletim.ts';
import { pdfText } from './pdfText.ts';

const parseBoletim = (text: string) => new BoletimSigaa(eca).parse(text);

const page = `Aluno(a): JOÃO DA SILVA - 20300000000
2031.2
Código Disciplina Resultado Final Faltas Situação
ROB000001\tROBÓTICA\t--\t1\tMATRICULADO
MA1000002 MANUTENÇÃO -- 2 MATRICULADO
2031.1
GE1000003 GESTÃO DA PRODUÇÃO 1,0 3 REPROVADO
IN1000004 INTELIGÊNCIA ARTIFICIAL 0,0 40 REP. FALTA
SH1000005 SISTEMAS HIDRÁULICOS E PNEUMÁTICOS 10,0 0 APROVADO
2030.2
MET000006 METROLOGIA 7,0 1 APROVADO
GE1000003 GESTÃO DA PRODUÇÃO 8,0 4 APROVADO
ROB000001 ROBÓTICA 1,5 5 REPROVADO
ECE000007 ECONOMIA PARA ENGENHARIA DISPENSADO
IE1000008 INTRODUÇÃO À ENGENHARIA DE CONTROLE E AUTOMAÇÃO 7,5 6 APROVADO
OPT000009 OPTATIVA INVENTADA 8,5 2 APROVADO
SIGAA | Copyright`;
const passed = (term: string) => ({ term, ongoing: false });
const want = {
  name: 'João',
  approved: ['IEC', 'MET', 'SHP', 'ECE', 'GEP'],
  enrolled: ['ROB', 'MAN'],
  unknown: ['OPTATIVA INVENTADA'],
  entries: new Map([
    ['IEC', passed('2030.2')],
    ['MET', passed('2030.2')],
    ['SHP', passed('2031.1')],
    ['ECE', passed('2030.2')],
    ['GEP', passed('2030.2')],
    ['ROB', { term: '2031.2', ongoing: true }],
    ['MAN', { term: '2031.2', ongoing: true }],
  ]),
};
const enc = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));

test('lê aprovadas, em curso, desconhecidas e períodos', () => {
  expect(parseBoletim(page)).toStrictEqual(want);
});

test('texto que não é boletim não aprova nada', () => {
  expect(parseBoletim('CA1 Cálculo I aprovado')).toStrictEqual({
    name: '',
    approved: [],
    enrolled: [],
    unknown: [],
    entries: new Map(),
  });
});

test('mostra só o primeiro nome', () => {
  const nameIn = (line: string) => parseBoletim(line).name;
  expect(nameIn('Aluno(a):  ANA-CLARA DE SOUZA - 2030 Curso: X')).toBe('Ana-Clara');
  expect(nameIn('Aluno(a): JOA\u0303O SILVA - 2030')).toBe('João');
  expect(nameIn('Aluno(a): Curso: ENGENHARIA - 280')).toBe('');
  expect(nameIn('Portal do Discente')).toBe('');
});

test('PDF com glifos de 2 bytes, ToUnicode deslocado e conteúdo compactado', async () => {
  const glyphs = (s: string) => [...s].map((c) => (c.charCodeAt(0) + 1).toString(16).padStart(4, '0')).join('');
  const content = page
    .split('\n')
    .map((l, i) => `BT /F1 9 Tf 1 0 0 1 0 ${700 - i * 10} Tm <${glyphs(l)}> Tj ET`)
    .join('\n');
  const zip = async (s: string) =>
    new Uint8Array(
      await new Response(new Blob([enc(s)]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer(),
    );
  const z = Array.from(await zip(content), (b) => String.fromCharCode(b)).join('');
  const cmap = '1 begincodespacerange <0000> <FFFF> endcodespacerange 1 beginbfrange <0002> <0100> <0001> endbfrange';
  const pdf = `%PDF-1.4
1 0 obj <</Type /Page /Resources <</Font <</F1 2 0 R>>>> /Contents 4 0 R>> endobj
2 0 obj <</Type /Font /ToUnicode 3 0 R>> endobj
3 0 obj <</Length ${cmap.length}>> stream\n${cmap}\nendstream endobj
4 0 obj <</Filter /FlateDecode /Length ${z.length}>> stream\n${z}\nendstream endobj`;
  expect(parseBoletim(await pdfText(enc(pdf)))).toStrictEqual(want);
  expect(await pdfText(enc('não é pdf'))).toBe('');
});

test('PDF com bytes 0x80–0x9F no texto, como o Ghostscript grava', async () => {
  const raw = `%PDF-1.4
1 0 obj <</Type /Page /Resources <</Font <</F1 2 0 R>>>> /Contents 4 0 R>> endobj
2 0 obj <</Type /Font /ToUnicode 3 0 R>> endobj
3 0 obj <<>> stream\n1 begincodespacerange <0000><FFFF> endcodespacerange 1 beginbfchar <0082><00C1> endbfchar\nendstream endobj
4 0 obj <<>> stream\nBT /F1 9 Tf (\x00\x82) Tj ET\nendstream endobj`;
  expect((await pdfText(enc(raw))).trim()).toBe('Á');
});

test('PDF do Android: /Contents aponta para uma lista de blocos', async () => {
  const mobile = [
    '%PDF-1.4',
    '1 0 obj\n<</Type/Page/Contents 2 0 R /Resources<<>>>>\nendobj',
    '2 0 obj\n[ 3 0 R  4 0 R ]\nendobj',
    '3 0 obj\n<</Length 19>>stream\nBT (Calculo) Tj ET  \nendstream\nendobj',
    '4 0 obj\n<</Length 19>>stream\nBT (Numerico) Tj ET \nendstream\nendobj',
  ].join('\n');
  expect((await pdfText(new TextEncoder().encode(mobile))).trim().replace(/\s+/g, ' ')).toBe('Calculo Numerico');
});
