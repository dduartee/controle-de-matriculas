import { useEffect, useRef, useState } from 'react';
import { Box } from '@chakra-ui/react';
import type { Cena } from './desenho.ts';
import { pistoes } from './pistoes.ts';
import { solda } from './solda.ts';
import { torno } from './torno.ts';

const CENAS: Record<string, Cena> = { pistoes, torno, solda };
const LAST_KEY = 'controle-matriculas:cena';

/** Sorteia uma máquina diferente da que apareceu no acesso anterior. */
function pick(): Cena {
  let last: string | null = null;
  try {
    last = localStorage.getItem(LAST_KEY);
  } catch {
    // localStorage bloqueado: sorteia entre todas
  }
  const names = Object.keys(CENAS).filter((name) => name !== last),
    name = names[Math.floor(Math.random() * names.length)];
  try {
    localStorage.setItem(LAST_KEY, name);
  } catch {
    // idem
  }
  return CENAS[name];
}
/** Uma por acesso: voltar ao Início não troca. */
let chosen: Cena | undefined;

/** Semana montada por uma máquina de oficina. Só ilustra, por isso é uma imagem para leitor de tela; clicar pausa ou continua. */
export function Oficina() {
  const cena = (chosen ??= pick());
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const time = useRef(0);
  const paused = useRef(false);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!width) return;
    const el = svg.current!,
      { height, back, frame } = cena.draw(width),
      calm = matchMedia('(prefers-reduced-motion: reduce)');
    el.setAttribute('width', String(width));
    el.setAttribute('height', String(Math.ceil(height)));
    el.innerHTML = `<g>${back}</g><g></g>`;
    const moving = el.lastElementChild!;
    let frameId = 0,
      last = 0,
      visible = false;
    const show = () => {
      moving.innerHTML = frame(calm.matches ? cena.still : time.current);
    };
    const tick = (now: number) => {
      time.current = (time.current + Math.min(50, now - last) / 1000) % cena.seconds;
      last = now;
      show();
      frameId = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frameId);
      show();
      if (!visible || paused.current || calm.matches) return;
      last = performance.now();
      frameId = requestAnimationFrame(tick);
    };
    const toggle = () => {
      paused.current = !paused.current;
      update();
    };
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    show();
    seen.observe(el);
    calm.addEventListener('change', update);
    el.addEventListener('click', toggle);
    return () => {
      cancelAnimationFrame(frameId);
      seen.disconnect();
      calm.removeEventListener('change', update);
      el.removeEventListener('click', toggle);
    };
  }, [cena, width]);
  return (
    <Box
      ref={box}
      mt={{ base: '18px', lg: '28px' }}
      mb={{ base: '22px', lg: '0' }}
      minH={{ base: '220px', lg: '266px' }}
    >
      <svg ref={svg} role="img" aria-label={cena.label} style={{ display: 'block' }} />
    </Box>
  );
}
