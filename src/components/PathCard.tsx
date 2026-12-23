import { useState } from 'react';
import { Box, Flex, Heading, Text } from '@chakra-ui/react';
import { curso, plan } from '../atual.ts';
import type { PathNode, State } from '../lib/planejador.ts';
import { C, semColor } from '../theme.ts';
import { Board, type LineStyle } from './Board.tsx';
import { Action, Card } from './ui.tsx';

const COL = 142;
const ROW = 60;
const W = 124;
const H = 50;
const HEAD = 30;
/** Linhas claras: ligam os cartões sem competir com os nomes. */
const SOFT = 0.45;
const LABEL: Record<PathNode, string> = { new: 'escolhida', approved: 'aprovada', missing: 'falta' };

/** Mesma ordem da etapa Próximas: primeiro quem abre a sequência mais longa. */
const orderedCodes = (sem: number): string[] =>
  curso
    .semCourses(sem)
    .map((c) => c.code)
    .sort(curso.byChain);

export function PathCard({ state }: { state: State }) {
  const [full, setFull] = useState(false);
  const path = plan.pathOf(state);
  const line = (from: string, to: string, co: boolean): LineStyle =>
    !co && path.has(from) && path.has(to)
      ? {
          color: semColor(curso.sems, curso.byCode.get(to)!.semester),
          width: path.get(to) === 'new' ? 2.4 : 1.7,
          opacity: SOFT,
        }
      : { color: C.line, width: 1, opacity: 0.2 };

  return (
    <Card as="section" aria-label="Caminho até as escolhidas">
      <Flex justify="space-between" align="center" gap="10px" wrap="wrap" mb="14px">
        <Box>
          <Heading as="h2" fontSize="17px" fontWeight="700" color={C.dark}>
            Caminho até as escolhidas
          </Heading>
          <Text fontSize="13px" color={C.muted}>
            Cada cor é um semestre. As preenchidas são as escolhidas; as tracejadas ainda faltam.
          </Text>
        </Box>
        <Action look="outline" h="32px" fontSize="13px" aria-pressed={full} onClick={() => setFull(!full)}>
          {full ? 'Ver só o caminho' : 'Ver curso inteiro'}
        </Action>
      </Flex>
      {full ? (
        <Board
          label="Curso inteiro, com o caminho destacado"
          rows={curso.sems.map((sem) => {
            const codes = orderedCodes(sem);
            return {
              sem,
              codes,
              color: semColor(curso.sems, sem),
              note: `${codes.filter((c) => state.approved.has(c)).length}/${codes.length} aprovadas`,
            };
          })}
          card={(code) => (
            <Box key={code} data-card={code} bg="white" rounded="8px">
              <Node code={code} kind={path.get(code)} />
            </Box>
          )}
          line={line}
        />
      ) : (
        <CompactPath path={path} />
      )}
    </Card>
  );
}

function Node({ code, kind }: { code: string; kind?: PathNode }) {
  const c = curso.byCode.get(code)!;
  const color = semColor(curso.sems, c.semester);
  const look = {
    new: { bg: color, color: 'white', borderColor: color },
    approved: { bg: 'white', color: C.dark, borderColor: C.border, borderLeft: `4px solid ${color}` },
    missing: { bg: C.amberSoft, color: '#7B341E', borderColor: C.amber, borderStyle: 'dashed' },
  }[kind ?? 'approved'];
  return (
    <Box
      h="100%"
      minH={`${H}px`}
      px="8px"
      py="4px"
      rounded="8px"
      borderWidth="1.5px"
      lineHeight="1.25"
      opacity={kind ? 1 : 0.35}
      display="flex"
      alignItems="center"
      title={c.name + (kind ? ` · ${LABEL[kind]}` : '')}
      data-node={kind}
      data-code={code}
      {...look}
    >
      <Text
        fontSize="11px"
        fontWeight="600"
        lineClamp={3}
        overflowWrap="anywhere"
        css={{ hyphens: 'auto', hyphenateLimitChars: '14' }}
      >
        {c.name}
      </Text>
    </Box>
  );
}

/** Só as disciplinas do caminho, em colunas por semestre. */
function CompactPath({ path }: { path: Map<string, PathNode> }) {
  const cols = curso.sems
    .map((sem) => ({ sem, codes: orderedCodes(sem).filter((c) => path.has(c)) }))
    .filter((c) => c.codes.length);
  const pos = new Map(
    cols.flatMap((c, i) => c.codes.map((code, j) => [code, { x: i * COL, y: HEAD + j * ROW, col: i }] as const)),
  );
  const width = cols.length * COL - (COL - W);
  const height = HEAD + Math.max(...cols.map((c) => c.codes.length)) * ROW;
  return (
    <Box overflowX="auto" pb="4px" tabIndex={0} role="group" aria-label="Caminho por semestre">
      <Box position="relative" w={`${width}px`} h={`${height}px`} isolation="isolate">
        <svg width={width} height={height} style={{ position: 'absolute' }} aria-hidden>
          {[...path.keys()].flatMap((to) =>
            curso.byCode.get(to)!.prerequisites.map((from) => {
              const a = pos.get(from)!;
              const b = pos.get(to)!;
              const [y1, y2] = [a.y + H / 2, b.y + H / 2];
              // Mesmo semestre: contorna pela esquerda da coluna.
              const d =
                a.col === b.col
                  ? `M${a.x} ${y1} C${a.x - 14} ${y1} ${b.x - 14} ${y2} ${b.x} ${y2}`
                  : `M${a.x + W} ${y1} C${(a.x + W + b.x) / 2} ${y1} ${(a.x + W + b.x) / 2} ${y2} ${b.x} ${y2}`;
              return (
                <path
                  key={from + to}
                  d={d}
                  fill="none"
                  stroke={semColor(curso.sems, curso.byCode.get(to)!.semester)}
                  strokeWidth={path.get(to) === 'new' ? 2.4 : 1.7}
                  opacity={SOFT}
                />
              );
            }),
          )}
        </svg>
        {cols.map((c, i) => (
          <Text
            key={c.sem}
            as="h3"
            position="absolute"
            left={`${i * COL}px`}
            fontSize="12px"
            fontWeight="700"
            color={semColor(curso.sems, c.sem)}
          >
            {c.sem}º semestre
          </Text>
        ))}
        {[...pos].map(([code, p]) => (
          <Box
            key={code}
            position="absolute"
            left={`${p.x}px`}
            top={`${p.y}px`}
            w={`${W}px`}
            h={`${H}px`}
            bg="white"
            rounded="8px"
          >
            <Node code={code} kind={path.get(code)} />
          </Box>
        ))}
      </Box>
    </Box>
  );
}
