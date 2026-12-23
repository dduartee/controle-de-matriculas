import { useEffect, useRef, useState } from 'react';
import { Box } from '@chakra-ui/react';
import {
  AXES,
  armLayout,
  center,
  jog,
  mix,
  points,
  sCurve,
  segment,
  slowest,
  solve,
  timing,
  type ArmLayout,
  type Joint,
  type Joints,
  type Pose,
  type Pt,
  type Rect,
  type Segment,
  type SketchBlock,
} from '../lib/arm.ts';
import { DAYS } from '../campi/types.ts';
import { C } from '../theme.ts';

/** Desenho, sem dados reais. As duas do choque ficam por último. */
const BLOCKS: SketchBlock[] = [
  { day: 0, from: 0, to: 1, color: C.blue },
  { day: 0, from: 2, to: 3, color: C.purple },
  { day: 1, from: 0, to: 2, color: C.amber },
  { day: 2, from: 0, to: 1, color: C.blue },
  { day: 3, from: 0, to: 3, color: C.green },
  { day: 4, from: 1, to: 2, color: '#78350f' },
  { day: 2, from: 2, to: 3, color: C.red, side: 'left' },
  { day: 2, from: 2, to: 3, color: C.red, side: 'right' },
];
const [LEFT, RIGHT] = [BLOCKS.length - 2, BLOCKS.length - 1];
const pairOf = (i: number) => (i === LEFT ? RIGHT : i === RIGHT ? LEFT : -1);
/** Os que o braço coloca, na ordem, e como esperam na pilha (de baixo para cima). Os de segunda já começam no lugar: lá o cotovelo sairia da tela. */
const DELIVERIES = [2, 3, 4, 5, LEFT, RIGHT];
const PILE = [
  [LEFT, 4, 2],
  [RIGHT, 5, 3],
];

/** Abertura de cada dedo da garra, em medidas da logo. */
const [CLOSED, HOLDING, OPEN] = [0, 1.5, 4.5];
const GLOW = '#81E6D9';

const FOUND_KEY = 'planejador-eca:braco';
let found = false;
try {
  found = localStorage.getItem(FOUND_KEY) === '1';
} catch {
  // localStorage bloqueado: o destaque volta a cada visita
}
function rememberFound() {
  if (found) return;
  found = true;
  try {
    localStorage.setItem(FOUND_KEY, '1');
  } catch {
    // idem
  }
}

/** Semana montada pelo braço da logo. Só ilustra: clicar num bloco o tira ou devolve, e arrastar o braço move cada junta, sem mexer nas escolhidas. Por isso é uma imagem para leitor de tela e não recebe foco. */
export function RobotWeek() {
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const built = useRef(false);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!width) return;
    // Ao mudar de tamanho com a semana pronta, não monta de novo.
    return run(svg.current!, armLayout(width, matchMedia('(min-width: 64em)').matches, BLOCKS), built.current, () => {
      built.current = true;
    });
  }, [width]);
  return (
    <Box
      ref={box}
      mt={{ base: '18px', lg: '28px' }}
      mb={{ base: '22px', lg: '0' }}
      minH={{ base: '220px', lg: '266px' }}
    >
      <svg
        ref={svg}
        role="img"
        aria-label="Desenho de um braço robótico montando os horários da semana, com um choque na quarta"
        style={{ display: 'block', overflow: 'visible', position: 'relative', touchAction: 'manipulation' }}
      />
    </Box>
  );
}

/** Peça afunilada entre duas juntas, como na logo. */
function linkPath(len: number, r1: number, r2: number): string {
  const a = Math.acos((r1 - r2) / len),
    c = Math.cos(a),
    s = Math.sin(a);
  return `M${r1 * c} ${-r1 * s}L${len + r2 * c} ${-r2 * s}A${r2} ${r2} 0 0 1 ${len + r2 * c} ${r2 * s}L${r1 * c} ${r1 * s}A${r1} ${r1} 0 1 1 ${r1 * c} ${-r1 * s}Z`;
}

function draw(l: ArmLayout): string {
  const { k } = l;
  const days = DAYS.map((day, d) => {
    const x = d * (l.dayW + l.gap);
    return `<text x="${x + l.dayW / 2}" y="${l.top - 9}" text-anchor="middle" font-size="${k > 3 ? 13 : 12}" font-weight="700" fill="${C.muted}">${day}</text>
      <rect x="${x}" y="${l.top}" width="${l.dayW}" height="${l.dayH}" rx="8" fill="${C.page}"/>
      ${[0, 1, 2, 3].map((s) => `<rect x="${x}" y="${l.slotY(s)}" width="${l.dayW}" height="${l.slot}" fill="none" stroke="${C.border}"/>`).join('')}`;
  });
  const gaps = BLOCKS.map((b, i) => {
    const r = l.cell(b, false);
    return `<rect class="gap" data-gap="${i}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="6"/>`;
  });
  const blocks = BLOCKS.map(
    (_, i) =>
      `<g class="block" data-block="${i}"><g><rect rx="6" fill="white"/><rect rx="6" fill="currentColor" fill-opacity=".16"/><rect rx="1.5" fill="currentColor"/><rect rx="2.5" fill="currentColor"/><rect rx="2.5" fill="currentColor" fill-opacity=".35"/></g></g>`,
  );
  const hole = (x: number, r: number) =>
    `<g transform="translate(${x} 0)"><circle class="hole" r="${r * k}" stroke="none"/><circle class="ping" r="${r * k}"/></g>`;
  // A cópia transparente, mais larga, facilita pegar a peça com o dedo.
  const link = (len: number, r1: number, r2: number) =>
    `<path d="${linkPath(len, r1 * k, r2 * k)}" fill="none" stroke="transparent" stroke-width="14"/><path d="${linkPath(len, r1 * k, r2 * k)}"/>`;
  return `<style>
    .block{cursor:pointer;transition:color .25s}
    .block.shake>g{animation:arm-shake .32s ease-in-out}
    .gap{display:none;fill:transparent;cursor:pointer}
    .arm{fill:${C.teal};stroke:white;stroke-width:${0.5 * k};stroke-linejoin:round;paint-order:stroke;pointer-events:none}
    .hole{fill:white;transition:fill .15s}
    .ping{display:none;fill:none;stroke:#4FD1C5;stroke-width:${0.9 * k};pointer-events:none}
    .ready [data-joint]{pointer-events:all;cursor:grab}
    .ready [data-joint].on{cursor:grabbing}
    .ready .on .hole{fill:${GLOW}}
    @media(hover:hover){
      .block:hover{filter:drop-shadow(0 3px 4px #1A202C33)}
      .gap:hover{fill:${C.teal};fill-opacity:.08}
      .ready [data-joint]:hover .hole{fill:${GLOW}}
    }
    .hint .hole{fill:${GLOW};animation:arm-glow 2.4s infinite}
    .hint .ping{display:inline;opacity:0;animation:arm-ping 2.4s infinite ease-out}
    .hint [data-joint=shoulder] :is(.hole,.ping){animation-delay:.25s}
    .hint [data-joint=elbow] :is(.hole,.ping){animation-delay:.5s}
    @keyframes arm-glow{0%,50%,100%{fill:white}12%,30%{fill:${GLOW}}}
    @keyframes arm-ping{0%{transform:scale(1);opacity:1}45%,100%{transform:scale(3.4);opacity:0}}
    @keyframes arm-shake{25%,75%{transform:translateX(-3px)}50%{transform:translateX(3px)}}
  </style>${days.join('')}
  <rect y="${l.floor}" width="${l.width}" height="3" rx="1.5" fill="${C.line}"/>
  <g>${gaps.join('')}</g><g>${blocks.join('')}</g>
  <g class="arm">
    <g data-joint="base" data-part="base"><g transform="scale(${k})" stroke-width=".5"><path d="M-7.8 0h15.6L9 8.5H-9z"/><rect x="-14" y="10.7" width="28" height="6" rx="1.5"/></g></g>
    <g data-joint="wrist" data-part="grip"><g transform="scale(${k})" stroke-width=".5"><rect x="-11" y="3" width="22" height="18" fill="transparent" stroke="none"/><path data-part="fingerL" d="M-8.5 9h4v10.5l-4-2.5z"/><path data-part="fingerR" d="M8.5 9h-4v10.5l4-2.5z"/><rect data-part="palm" y="6.5" height="4.5" rx="2"/><rect x="-2.2" width="4.4" height="8" stroke="none"/></g></g>
    <g data-joint="elbow" data-part="fore">${link(l.fore, 5.6, 4.2)}${hole(l.fore, 1.8)}</g>
    <g data-joint="shoulder" data-part="upper">${link(l.upper, 5.8, 5.6)}${hole(l.upper, 2.5)}</g>
    <g data-joint="base" data-part="hub"><circle r="${7.8 * k}"/>${hole(0, 3.2)}</g>
  </g>`;
}

const attrs = (el: Element, values: Record<string, number | string>) => {
  for (const name in values) el.setAttribute(name, String(values[name]));
};

/** Desenha e anima. O movimento segue a prática industrial: desloca pelas juntas, desce e sobe reto, emenda os trechos e só para ao pegar e soltar. */
function run(svg: SVGSVGElement, l: ArmLayout, built: boolean, onBuilt: () => void): () => void {
  attrs(svg, { width: l.width, height: l.height });
  svg.innerHTML = draw(l);
  svg.classList.remove('ready', 'hint');
  const part = (name: string) => svg.querySelector(`[data-part=${name}]`)!;
  const parts = {
    base: part('base'),
    hub: part('hub'),
    upper: part('upper'),
    fore: part('fore'),
    grip: part('grip'),
    fingerL: part('fingerL'),
    fingerR: part('fingerR'),
    palm: part('palm'),
  };
  const blockEls = BLOCKS.map((_, i) => svg.querySelector<SVGGElement>(`[data-block="${i}"]`)!);
  const gapEls = BLOCKS.map((_, i) => svg.querySelector<SVGRectElement>(`[data-gap="${i}"]`)!);
  /** Quem pede menos movimento vê a semana pronta, e os blocos trocam de lugar na hora. */
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ready = still || built;
  const lift = 7 * l.k;

  // --- Blocos: na semana, na garra ou na pilha ---
  const chipAt = (c: Pt): Rect => ({ x: c.x - l.chip.w / 2, y: c.y - l.chip.h / 2, ...l.chip });
  const pile = ready ? [[], []] : PILE.map((column) => [...column]);
  const pileSpot = (i: number): Pt => {
    const column = pile[1].includes(i) ? 1 : 0;
    return { x: l.width - (column ? 8 : 21.5) * l.k, y: l.floor - l.chip.h * (pile[column].indexOf(i) + 0.5) - 1 };
  };
  const addToPile = (i: number) => pile[pile[1].length < pile[0].length ? 1 : 0].push(i);
  /** O que estava em cima desce. */
  const leavePile = (i: number) => {
    for (const column of pile) if (column.includes(i)) column.splice(column.indexOf(i), 1);
    for (const j of pile.flat()) goal[j] = chipAt(pileSpot(j));
  };
  const place = BLOCKS.map((_, i): 'week' | 'grip' | 'pile' => (ready || !DELIVERIES.includes(i) ? 'week' : 'pile'));
  const goal = BLOCKS.map((b, i) => (place[i] === 'pile' ? chipAt(pileSpot(i)) : l.cell(b, false)));
  const removed = new Set<number>();
  const queue: number[] = ready ? [] : [...DELIVERIES];
  const queued = new Set(queue);
  /** Atualiza lugares e cores; devolve se há choque. */
  const arrange = (): boolean => {
    const clash = place[LEFT] === 'week' && place[RIGHT] === 'week';
    BLOCKS.forEach((b, i) => {
      if (place[i] === 'week') goal[i] = l.cell(b, !!b.side && clash);
      blockEls[i].style.color = b.side && !clash ? C.teal : b.color;
      blockEls[i].style.pointerEvents = place[i] === 'week' || removed.has(i) ? '' : 'none';
      gapEls[i].style.display = removed.has(i) && place[pairOf(i)] !== 'week' ? 'inline' : '';
    });
    return clash;
  };
  arrange();
  const shown = goal.map((r) => ({ ...r }));

  // --- Movimento automático ---
  type Running = Segment & { t: number; early: number; done: (() => void) | null };
  const running: Running[] = [];
  /** Onde o último trecho pedido termina, e onde os trechos já concluídos deixaram o braço. */
  let planned = l.rest,
    settled = l.rest;
  let tip: Pt = l.rest;
  let joints = solve(l, l.rest);
  let open = CLOSED,
    openTo = CLOSED;
  let timer: { left: number; done: () => void } | null = null;
  const wait = (ms: number) =>
    new Promise<void>((done) => {
      timer = { left: ms, done };
    });
  /** `early` é a parte final do trecho em que o próximo já pode começar; 0 para no ponto. */
  const move = (to: Pt, { line = false, early = 0, load = 1 } = {}) =>
    new Promise<void>((done) => {
      const pose: Pose = { base: line ? planned.base : l.baseFor(to.x), x: to.x, y: to.y };
      running.push({ ...segment(l, planned, pose, line, load), t: 0, early, done });
      planned = pose;
    });
  const advance = (dt: number) => {
    for (const s of [...running]) {
      s.t += dt / s.time;
      if (s.done && s.t >= 1 - s.early) {
        s.done();
        s.done = null;
      }
    }
    const add = (a: Pose, b: Pose): Pose => ({ base: a.base + b.base, x: a.x + b.x, y: a.y + b.y });
    while (running[0]?.t >= 1) settled = add(settled, running.shift()!.at(1));
    const pose = running.reduce((sum, s) => add(sum, s.at(sCurve(s.t, s.ramp))), settled);
    tip = pose;
    joints = solve(l, pose);
  };
  const above = (p: Pt, h: number): Pt => ({ x: p.x, y: p.y - h });
  const carry = async (i: number, from: Pt, to: Pt, onGrip: () => void, onDrop: () => void) => {
    openTo = OPEN; // abre no caminho, não em cima da peça
    await move(above(from, lift), { early: 0.22 });
    await move(from, { line: true });
    openTo = HOLDING;
    await wait(130);
    place[i] = 'grip';
    blockEls[i].parentNode!.append(blockEls[i]); // passa por cima dos outros
    onGrip();
    arrange();
    await move(above(from, lift), { line: true, early: 0.4 });
    await move(above(to, lift * 0.7), { early: 0.22, load: 1.15 }); // com carga, mais devagar
    await move(to, { line: true });
    openTo = OPEN;
    await wait(90);
    onDrop();
    await move(above(to, lift * 0.7), { line: true, early: 0.4 });
  };
  const toWeek = (i: number) => {
    place[i] = 'week';
    removed.delete(i);
    const pair = pairOf(i);
    if (!arrange() || pair < 0) return;
    for (const j of [i, pair]) blockEls[j].classList.remove('shake');
    setTimeout(() => [i, pair].forEach((j) => blockEls[j].classList.add('shake')), 250);
  };
  const toPile = (i: number) => {
    place[i] = 'pile';
    removed.add(i);
    goal[i] = chipAt(pileSpot(i));
    arrange();
  };
  const put = (i: number) =>
    carry(
      i,
      pileSpot(i),
      center(l.cell(BLOCKS[i], place[pairOf(i)] === 'week')),
      () => leavePile(i),
      () => toWeek(i),
    );
  const take = (i: number) => {
    const from = center(goal[i]);
    goal[i] = chipAt(from); // encolhe para caber na garra
    addToPile(i);
    return carry(
      i,
      from,
      pileSpot(i),
      () => {},
      () => toPile(i),
    );
  };
  let busy = false;
  const setIdle = (idle: boolean) => {
    busy = !idle;
    svg.classList.toggle('ready', idle);
    svg.classList.toggle('hint', idle && !found);
  };
  const work = async () => {
    if (busy) return;
    setIdle(false);
    await goHome();
    while (queue.length) {
      while (queue.length) {
        const i = queue.shift()!;
        if (i === RIGHT && !removed.has(i) && place[i] === 'pile') await wait(350); // pausa para o choque ser notado
        await (place[i] === 'week' ? take(i) : put(i));
        queued.delete(i);
      }
      onBuilt();
      openTo = CLOSED;
      await move(l.rest);
    }
    setIdle(true);
  };
  const onClick = (e: MouseEvent) => {
    const target = (e.target as Element).closest<SVGElement>('[data-block], [data-gap]');
    if (!target) return;
    let i = Number(target.dataset.block ?? target.dataset.gap);
    if (removed.has(pairOf(i)) && place[i] === 'week') i = pairOf(i); // clicar na que ficou traz o choque de volta
    if (queued.has(i)) return;
    if (still) {
      if (place[i] === 'week') {
        addToPile(i);
        toPile(i);
      } else {
        leavePile(i);
        toWeek(i);
      }
    } else {
      queued.add(i);
      queue.push(i);
      void work();
    }
    wake();
  };

  // --- Modo manual: com o braço parado, cada parte arrastada move só o seu eixo ---
  let manual: Joints | null = null;
  let homing: { from: Joints; t: number; time: number; ramp: number; done: () => void } | null = null;
  let drag: { joint: Joint; id: number; start: Pt; last: number; moved: boolean; el: Element } | null = null;
  const release = () => {
    drag?.el.classList.remove('on');
    drag = null;
  };
  /** Antes de trabalhar de novo, volta à posição de descanso. */
  const goHome = () =>
    new Promise<void>((done) => {
      release();
      if (!manual) return done();
      homing = { from: joints, t: 0, ...timing(slowest(l, joints, solve(l, settled))), done };
    });
  /** Posição do cursor no eixo: ao longo do trilho ou em volta da junta. */
  const along = (joint: Joint, p: Pt) => {
    if (joint === 'base') return p.x;
    const c = points(l, joints)[joint];
    return Math.atan2(p.y - c.y, p.x - c.x);
  };
  const cursor = (e: PointerEvent): Pt => {
    const r = svg.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onFound = () => {
    rememberFound();
    svg.classList.remove('hint');
  };
  const onDown = (e: PointerEvent) => {
    const el = (e.target as Element).closest<SVGElement>('[data-joint]');
    if (!el || busy || drag || e.button) return;
    e.preventDefault();
    const joint = el.dataset.joint as Joint,
      start = cursor(e);
    drag = { joint, id: e.pointerId, start, last: along(joint, start), moved: false, el };
    el.classList.add('on');
    svg.setPointerCapture(e.pointerId);
  };
  /** Arrastar o braço com o dedo não rola a página; touch-action não vale em partes de um SVG. */
  const onTouch = (e: TouchEvent) => {
    if (!busy && (e.target as Element).closest('[data-joint]')) e.preventDefault();
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerId !== drag?.id) return;
    const p = cursor(e),
      now = along(drag.joint, p);
    if (!drag.moved && Math.hypot(p.x - drag.start.x, p.y - drag.start.y) < 4) return;
    if (drag.moved) {
      const by = now - drag.last;
      manual = jog(
        l,
        manual ?? joints,
        drag.joint,
        drag.joint === 'base' ? by : Math.atan2(Math.sin(by), Math.cos(by)),
      );
    }
    drag.last = now;
    drag.moved = true;
    onFound();
    wake();
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== drag?.id) return;
    if (e.type === 'pointerup' && !drag.moved && drag.joint === 'wrist') {
      // clicar na garra abre e fecha
      openTo = openTo === CLOSED ? OPEN : CLOSED;
      onFound();
      wake();
    }
    release();
  };

  // --- Quadros: só desenha enquanto algo se move ---
  const step = (dt: number) => {
    const ease = (rate: number) => (still ? 1 : 1 - Math.exp((-rate * dt) / 1000));
    let moving = busy;
    const toward = (now: number, to: number, rate: number, eps: number) => {
      const next = now + (to - now) * ease(rate);
      if (Math.abs(to - next) < eps) return to;
      moving = true;
      return next;
    };
    if (timer && (timer.left -= dt) <= 0) {
      const { done } = timer;
      timer = null;
      done();
    }
    if (homing) {
      homing.t += dt / homing.time;
      joints = mix(homing.from, solve(l, settled), sCurve(homing.t, homing.ramp));
      if (homing.t >= 1) {
        const { done } = homing;
        homing = manual = null;
        done();
      }
    } else if (manual) {
      const next = { ...joints };
      for (const n of AXES) next[n] = toward(joints[n], manual[n], 24, n === 'base' ? 0.1 : 0.0005);
      joints = next;
    } else advance(dt);
    open = toward(open, openTo, 22, 0.01);

    const { elbow, wrist } = points(l, joints);
    const pivot = (el: Element, p: Pt, angle = 0) =>
      attrs(el, { transform: `translate(${p.x} ${p.y}) rotate(${(angle * 180) / Math.PI})` });
    const shoulder = { x: joints.base, y: l.shoulder };
    pivot(parts.base, shoulder);
    pivot(parts.hub, shoulder);
    pivot(parts.upper, shoulder, joints.upper);
    pivot(parts.fore, elbow, joints.fore);
    pivot(parts.grip, wrist, joints.grip);
    attrs(parts.fingerL, { transform: `translate(${-open} 0)` });
    attrs(parts.fingerR, { transform: `translate(${open} 0)` });
    attrs(parts.palm, { x: -8.5 - open, width: 17 + 2 * open });

    BLOCKS.forEach((_, i) => {
      const r = shown[i];
      if (place[i] === 'grip') Object.assign(r, chipAt(tip));
      else for (const n of ['x', 'y', 'w', 'h'] as const) r[n] = toward(r[n], goal[i][n], 13, 0.1);
      const [paper, tint, edge, title, info] = blockEls[i].firstElementChild!.children;
      const pad = Math.min(10, r.w * 0.18),
        line = Math.min(7, r.h * 0.16),
        inner = r.w - 2 * pad;
      attrs(blockEls[i], { transform: `translate(${r.x} ${r.y})` });
      attrs(paper, { width: r.w, height: r.h });
      attrs(tint, { width: r.w, height: r.h });
      attrs(edge, { width: 3, height: r.h });
      attrs(title, { x: pad, y: pad * 0.9, width: inner * 0.9, height: line });
      attrs(info, { x: pad, y: pad * 0.9 + line * 2, width: inner * 0.6, height: line });
    });
    return moving;
  };
  let stopped = false,
    frameId = 0,
    last = 0;
  const frame = (now: number) => {
    const moving = step(Math.min(40, Math.max(0, now - last)));
    last = now;
    frameId = moving ? requestAnimationFrame(frame) : 0;
  };
  function wake() {
    if (frameId || stopped) return;
    last = performance.now();
    frameId = requestAnimationFrame(frame);
  }
  /** Simula o começo antes de desenhar: a página abre com o braço já em movimento, levando o primeiro bloco. */
  const startMoving = async () => {
    void work();
    const [first] = DELIVERIES,
      from = l.baseFor(pileSpot(first).x),
      to = l.baseFor(center(l.cell(BLOCKS[first], false)).x);
    const underway = () => place[first] === 'grip' && Math.abs(joints.base - from) > Math.abs(to - from) * 0.3;
    for (let n = 0; n < 400 && !stopped && !underway(); n++) {
      step(8);
      for (let tick = 0; tick < 6; tick++) await null; // deixa as etapas encadeadas avançarem
    }
    wake();
  };

  svg.addEventListener('click', onClick);
  svg.addEventListener('touchstart', onTouch, { passive: false });
  svg.addEventListener('pointerdown', onDown);
  svg.addEventListener('pointermove', onMove);
  svg.addEventListener('pointerup', onUp);
  svg.addEventListener('pointercancel', onUp);
  if (ready) {
    setIdle(true);
    step(0);
  } else void startMoving();
  return () => {
    stopped = true;
    cancelAnimationFrame(frameId);
    svg.removeEventListener('click', onClick);
    svg.removeEventListener('touchstart', onTouch);
    svg.removeEventListener('pointerdown', onDown);
    svg.removeEventListener('pointermove', onMove);
    svg.removeEventListener('pointerup', onUp);
    svg.removeEventListener('pointercancel', onUp);
  };
}
