import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Box, Text, chakra } from '@chakra-ui/react';
import { curso } from '../atual.ts';
import { C } from '../theme.ts';
import { plural } from '../lib/text.ts';

export interface LineStyle {
  color: string;
  width: number;
  opacity?: number;
}
export interface Row {
  sem: number;
  codes: string[];
  color?: string;
  note?: string;
}
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Liga duas caixas de cima para baixo; na mesma linha do quadro, por um arco embaixo delas. */
function curve(p: Rect, q: Rect): string {
  const [a, b] = p.y <= q.y ? [p, q] : [q, p];
  const ax = a.x + a.w / 2;
  const bx = b.x + b.w / 2;
  const ay = a.y + a.h;
  if (b.y < ay) {
    const by = b.y + b.h;
    const low = Math.max(ay, by) + 16;
    return `M${ax} ${ay} C${ax} ${low} ${bx} ${low} ${bx} ${by}`;
  }
  const mid = (ay + b.y) / 2;
  return `M${ax} ${ay} C${ax} ${mid} ${bx} ${mid} ${bx} ${b.y}`;
}

/** Quadro por semestre com as linhas de pré-requisito (cheias) e co-requisito (tracejadas) atrás dos cartões. */
export function Board({
  rows,
  card,
  line,
  label,
}: {
  rows: Row[];
  card: (code: string) => ReactNode;
  line: (from: string, to: string, co: boolean) => LineStyle | null;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [rects, setRects] = useState<Record<string, Rect>>({});

  const measure = () => {
    const board = ref.current;
    if (!board) return;
    const o = board.getBoundingClientRect();
    const next: Record<string, Rect> = {};
    for (const el of board.querySelectorAll<HTMLElement>('[data-card]')) {
      const r = el.getBoundingClientRect();
      next[el.dataset.card!] = { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
    }
    setRects((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  };
  // Sem lista de dependências: qualquer mudança de etiqueta pode alterar a altura de um cartão.
  useLayoutEffect(measure);
  useLayoutEffect(() => {
    const ro = new ResizeObserver(measure);
    ro.observe(ref.current!);
    return () => ro.disconnect();
  }, []);

  const lines = Object.keys(rects).flatMap((to) => {
    const c = curso.byCode.get(to)!;
    return [
      ...c.prerequisites.map((from) => ({ from, to, co: false })),
      ...c.corequisites.map((from) => ({ from, to, co: true })),
    ].filter((l) => rects[l.from]);
  });

  return (
    <Box
      ref={ref}
      role="group"
      aria-label={label}
      position="relative"
      isolation="isolate"
      bg="white"
      borderWidth="1px"
      borderColor={C.border}
      rounded="12px"
      p={{ base: '12px', md: '16px' }}
      display="flex"
      flexDirection="column"
      gap={{ base: '18px', md: '26px' }}
    >
      <chakra.svg
        display={{ base: 'none', md: 'block' }}
        position="absolute"
        inset="0"
        w="100%"
        h="100%"
        zIndex="0"
        pointerEvents="none"
        aria-hidden
      >
        {lines.map(({ from, to, co }) => {
          const s = line(from, to, co);
          if (!s) return null;
          return (
            <path
              key={`${from}-${to}-${co}`}
              data-line={`${from}-${to}`}
              d={curve(rects[from], rects[to])}
              fill="none"
              stroke={s.color}
              strokeWidth={s.width}
              opacity={s.opacity}
              strokeDasharray={co ? '5 4' : undefined}
            />
          );
        })}
      </chakra.svg>
      {rows.map((r) => (
        <Box
          key={r.sem}
          as="section"
          aria-label={`${r.sem}º semestre`}
          zIndex="1"
          display="grid"
          gridTemplateColumns={{ base: '1fr', md: '70px minmax(0, 1fr)' }}
          gap={{ base: '8px', md: '12px' }}
        >
          <Box
            display={{ base: 'flex', md: 'block' }}
            alignItems="baseline"
            gap="8px"
            borderRightWidth={{ md: '2px' }}
            borderColor={r.color ?? C.border}
          >
            <Text as="h2" fontSize="17px" lineHeight="1.2" fontWeight="700" color={r.color ?? C.dark}>
              {r.sem}º
              <Text as="span" display={{ md: 'none' }}>
                {' '}
                semestre
              </Text>
            </Text>
            <Text fontSize="11px" color={C.muted}>
              {r.note ?? plural(r.codes.length, 'restante', 'restantes')}
            </Text>
          </Box>
          <Box
            display="grid"
            gap={{ base: '8px', md: '10px' }}
            gridTemplateColumns={{
              base: 'repeat(2, minmax(0, 1fr))',
              md: 'repeat(auto-fill, minmax(145px, 1fr))',
              lg: 'repeat(5, minmax(0, 1fr))',
            }}
          >
            {r.codes.map(card)}
          </Box>
        </Box>
      ))}
    </Box>
  );
}
