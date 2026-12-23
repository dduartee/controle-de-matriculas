/** Braço robótico do início, em 2D: base no trilho, ombro, cotovelo e punho. Medidas da logo (48 × 48) vezes `k`. */
export interface Pt {
  x: number;
  y: number;
}
export interface Rect extends Pt {
  w: number;
  h: number;
}
/** Posição da base e do centro da peça na garra, que fica na vertical. */
export interface Pose extends Pt {
  base: number;
}
/** Posição da base e ângulos absolutos, em radianos, de cada peça. */
export interface Joints {
  base: number;
  upper: number;
  fore: number;
  grip: number;
}
export const AXES = ['base', 'upper', 'fore', 'grip'] as const;
export type Joint = 'base' | 'shoulder' | 'elbow' | 'wrist';

export interface SketchBlock {
  day: number;
  from: number;
  to: number;
  color: string;
  side?: 'left' | 'right';
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const center = (r: Rect): Pt => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

export function armLayout(width: number, large: boolean, blocks: readonly SketchBlock[]) {
  const k = large ? 3.6 : 2.4;
  const [slot, pause, gap, top] = large ? [52, 16, 6, 24] : [44, 12, 4, 20];
  const dayW = (width - 42 * k - gap * 4) / 5; // à direita da semana ficam a pilha e o braço parado
  const dayH = slot * 4 + pause;
  const height = top + dayH + 5 * k;
  const floor = height - 3;
  const shoulder = floor - 16.7 * k;
  const gripLen = 16 * k; // do punho ao centro da peça
  const slotY = (s: number) => top + s * slot + Math.floor(s / 2) * pause;
  /** Lugar do bloco na semana; no choque, cada um fica com metade do dia. */
  const cell = ({ day, from, to, side }: SketchBlock, half: boolean): Rect => {
    const x = day * (dayW + gap) + 2,
      y = slotY(from) + 2,
      w = dayW - 4,
      h = slotY(to) - slotY(from) + slot - 4;
    return half ? { x: side === 'right' ? x + w / 2 + 1 : x, y, w: w / 2 - 1, h } : { x, y, w, h };
  };
  const highest = Math.max(...blocks.map((b) => Math.abs(center(cell(b, false)).y - gripLen - shoulder)));
  const reach = Math.hypot(19 * k, highest) * 1.18; // folga para o braço nunca esticar todo
  const baseFor = (x: number) => clamp(x - 19 * k, 14 * k, width - 14 * k);
  const restX = width - 9 * k;
  const rest: Pose = { base: baseFor(restX), x: restX, y: shoulder + 2.5 * k }; // a pose da logo
  return {
    k,
    width,
    height,
    slot,
    gap,
    top,
    dayW,
    dayH,
    floor,
    shoulder,
    gripLen,
    slotY,
    cell,
    baseFor,
    rest,
    upper: reach * 0.47,
    fore: reach * 0.53,
    chip: { w: 12 * k, h: 9 * k }, // bloco na garra e na pilha
  };
}
export type ArmLayout = ReturnType<typeof armLayout>;

/** Ângulos que levam a peça até a pose, sempre com o cotovelo para cima. */
export function solve(l: ArmLayout, p: Pose): Joints {
  const dx = p.x - p.base,
    dy = p.y - l.gripLen - l.shoulder;
  const d = clamp(Math.hypot(dx, dy), Math.abs(l.upper - l.fore) + 1, (l.upper + l.fore) * 0.9999);
  const upper = Math.atan2(dy, dx) - Math.acos(clamp((l.upper ** 2 + d * d - l.fore ** 2) / (2 * l.upper * d), -1, 1));
  return {
    base: p.base,
    upper,
    fore: Math.atan2(dy - Math.sin(upper) * l.upper, dx - Math.cos(upper) * l.upper),
    grip: 0,
  };
}

export function points(l: ArmLayout, j: Joints): { shoulder: Pt; elbow: Pt; wrist: Pt } {
  const elbow = { x: j.base + Math.cos(j.upper) * l.upper, y: l.shoulder + Math.sin(j.upper) * l.upper };
  return {
    shoulder: { x: j.base, y: l.shoulder },
    elbow,
    wrist: { x: elbow.x + Math.cos(j.fore) * l.fore, y: elbow.y + Math.sin(j.fore) * l.fore },
  };
}

/** Dentro dos limites das juntas e acima do chão. Dos lados o braço pode sair da tela: a base fica no trilho, então sempre dá para trazê-lo de volta. */
export function allowed(l: ArmLayout, j: Joints): boolean {
  const { k } = l,
    { elbow, wrist } = points(l, j),
    cos = Math.cos(j.grip),
    sin = Math.sin(j.grip);
  const corners = [-8.5, 8.5].flatMap((x) => [6.5, 19.5].map((y) => wrist.y + (sin * x + cos * y) * k));
  return (
    j.base >= 14 * k &&
    j.base <= l.width - 14 * k &&
    Math.abs(j.fore - j.upper) < 2.75 &&
    Math.abs(j.grip + Math.PI / 2 - j.fore) < 2.3 &&
    [...corners, elbow.y + 5.6 * k, wrist.y + 4.2 * k].every((y) => y <= l.floor)
  );
}

/** Move um eixo só, aos poucos, e para no último ponto permitido. O que vem depois da junta vai junto. */
export function jog(l: ArmLayout, from: Joints, joint: Joint, by: number): Joints {
  const steps = Math.ceil(Math.abs(by) / (joint === 'base' ? 1 : 0.01));
  let j = from;
  for (let i = 0; i < steps; i++) {
    const d = by / steps,
      next = { ...j };
    if (joint === 'base') next.base += d;
    else {
      next.grip += d;
      if (joint !== 'wrist') next.fore += d;
      if (joint === 'shoulder') next.upper += d;
    }
    if (!allowed(l, next)) break;
    j = next;
  }
  return j;
}

/** Curva S: arranca e freia com suavidade e anda em velocidade constante no meio. `ramp` é a parte do tempo de cada ponta, até 0,5. */
export function sCurve(t: number, ramp: number): number {
  const speed = 1 / (1 - ramp),
    edge = (u: number) => speed * ramp * (u ** 3 - u ** 4 / 2);
  if (t >= 1) return 1;
  if (t < ramp) return edge(t / ramp);
  return t > 1 - ramp ? 1 - edge((1 - t) / ramp) : speed * (t - ramp / 2);
}

const RAMP = 260;
/** Tempo (ms) e rampa para percorrer algo que, em velocidade máxima, levaria `cruise`. */
export function timing(cruise: number, rampMs = RAMP): { time: number; ramp: number } {
  const time = cruise > rampMs ? cruise + rampMs : 2 * Math.sqrt(Math.max(1, cruise) * rampMs);
  return { time, ramp: Math.min(0.5, rampMs / time) };
}

/** O eixo mais lento define o tempo; os outros o acompanham e todos chegam juntos. */
export const slowest = (l: ArmLayout, a: Joints, b: Joints) =>
  Math.max(...AXES.map((n) => Math.abs(b[n] - a[n]) / (n === 'base' ? l.width / 430 : 0.0052)));

export interface Segment {
  time: number;
  ramp: number;
  at: (s: number) => Pose;
}
/** Trecho entre duas poses, como deslocamento a partir da primeira: assim dois trechos emendados se somam. `line` desce e sobe reto; senão, vai pelas juntas. */
export function segment(l: ArmLayout, from: Pose, to: Pose, line: boolean, load = 1): Segment {
  const whole: Pose = { base: to.base - from.base, x: to.x - from.x, y: to.y - from.y };
  if (line)
    return {
      ...timing(Math.hypot(whole.x, whole.y) / (l.k * 0.075), RAMP * 0.45),
      at: (s) => ({ base: 0, x: whole.x * s, y: whole.y * s }),
    };
  const a = solve(l, from),
    b = solve(l, to);
  return {
    ...timing(slowest(l, a, b) * load),
    at: (s) => {
      if (s === 1) return whole;
      const j = mix(a, b, s),
        { wrist } = points(l, j);
      return { base: j.base - from.base, x: wrist.x - from.x, y: wrist.y + l.gripLen - from.y };
    },
  };
}

export const mix = (a: Joints, b: Joints, s: number): Joints => {
  const at = (n: keyof Joints) => a[n] + (b[n] - a[n]) * s;
  return { base: at('base'), upper: at('upper'), fore: at('fore'), grip: at('grip') };
};
