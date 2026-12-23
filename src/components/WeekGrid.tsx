import { useState } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { TriangleAlert } from 'lucide-react';
import { curso, plan } from '../atual.ts';
import { DAYS, type Day } from '../campi/types.ts';
import type { Block, State } from '../lib/planejador.ts';
import { C, planColor } from '../theme.ts';
import { Card, RawButton } from './ui.tsx';

const SLOT = 54;
const GAP = 20;
/** Topo de uma aula: há uma pausa a cada duas (intervalo, almoço, intervalo). */
const top = (g: number) => SLOT * g + GAP * Math.floor(g / 2);
const HEIGHT = top(curso.slots.length - 1) + SLOT;
const BREAKS = curso.slots
  .filter((s) => s.index > 0 && s.index % 2 === 0)
  .map((s) => (curso.opensTurno(s.index) ? 'almoço' : 'intervalo'));

export function WeekGrid({ state }: { state: State }) {
  const { blocks, clashKeys } = plan.analyze(state.planned);
  const lanes = plan.lanesOf(blocks);
  const [picked, setPicked] = useState<Day | null>(null);
  const day = picked ?? DAYS.find((d) => blocks.some((b) => b.entry.day === d)) ?? DAYS[0];

  return (
    <Card as="section" aria-label="Horários da semana" flex="1" minW="0">
      {/* Celular: um dia por vez. */}
      <Flex role="group" aria-label="Dia" display={{ base: 'flex', md: 'none' }} gap="4px" mb="12px">
        {DAYS.map((d) => {
          const today = blocks.filter((b) => b.entry.day === d);
          const clash = today.some((b) => clashKeys.has(b.key));
          return (
            <RawButton
              key={d}
              type="button"
              aria-pressed={d === day}
              aria-label={`${d}${today.length ? '' : ', sem aulas'}${clash ? ', com choque' : ''}`}
              onClick={() => setPicked(d)}
              flex="1"
              h="40px"
              textAlign="center"
              rounded="6px"
              fontWeight="700"
              bg={d === day ? C.teal : C.subtle}
              color={d === day ? 'white' : today.length ? C.dark : '#718096'}
            >
              {d}
              {clash && ' ⚠'}
            </RawButton>
          );
        })}
      </Flex>

      <Flex gap="6px">
        <Box w="42px" flexShrink={0} pt={{ md: '24px' }}>
          <Box position="relative" h={`${HEIGHT}px`} fontSize="12px">
            {curso.slots.map((s) => (
              <Text key={s.id} position="absolute" top={`${top(s.index)}px`}>
                {s.start}
              </Text>
            ))}
            {BREAKS.map((b, i) => (
              <Text key={i} position="absolute" top={`${top(2 * i + 2) - GAP + 3}px`} fontSize="10px" color={C.muted}>
                {b}
              </Text>
            ))}
          </Box>
        </Box>
        {DAYS.map((d) => (
          <Box key={d} flex="1" minW="0" display={{ base: d === day ? 'block' : 'none', md: 'block' }} data-day={d}>
            <Text
              display={{ base: 'none', md: 'block' }}
              h="24px"
              textAlign="center"
              fontSize="13px"
              fontWeight="700"
              color={C.muted}
            >
              {d}
            </Text>
            <Box position="relative" h={`${HEIGHT}px`} bg={C.page} rounded="8px" overflow="hidden">
              {curso.slots.map((s) => (
                <Box
                  key={s.id}
                  position="absolute"
                  insetX="0"
                  top={`${top(s.index)}px`}
                  h={`${SLOT}px`}
                  borderYWidth="1px"
                  borderColor={C.border}
                />
              ))}
              {blocks
                .filter((b) => b.entry.day === d)
                .map((b) => (
                  <BlockBox
                    key={b.key}
                    block={b}
                    clash={clashKeys.has(b.key)}
                    color={planColor(state.planned, b.code)}
                    {...lanes.get(b.key)!}
                  />
                ))}
            </Box>
          </Box>
        ))}
      </Flex>
    </Card>
  );
}

function BlockBox({
  block: { key, code, entry, g0, g1 },
  clash,
  color,
  lane,
  of,
}: {
  block: Block;
  clash: boolean;
  color: string;
  lane: number;
  of: number;
}) {
  const short = g0 === g1;
  const narrow = of > 1;
  const name = curso.nameOf(code);
  const time = `${entry.start}–${entry.end}`;
  const accent = clash ? C.red : color;
  return (
    <Box
      data-block={key}
      data-clash={clash || undefined}
      title={`${name} · ${time} · ${entry.room}${entry.note ? ` · ${entry.note.label}` : ''}`}
      position="absolute"
      top={`${top(g0) + 2}px`}
      h={`${top(g1) + SLOT - top(g0) - 4}px`}
      left={`calc(${(100 * lane) / of}% + 2px)`}
      w={`calc(${100 / of}% - 4px)`}
      p={short ? '3px 6px' : '6px'}
      overflow="hidden"
      rounded="6px"
      bg={`color-mix(in srgb, ${accent} 14%, white)`}
      borderLeft={`4px solid ${accent}`}
      fontSize="11px"
      lineHeight="1.25"
      color={C.body}
    >
      <Text
        fontSize={narrow ? '11px' : '12px'}
        fontWeight="700"
        color={accent}
        lineClamp={short ? (narrow ? 2 : 1) : 3}
        overflowWrap="anywhere"
        css={{ hyphens: 'auto' }}
      >
        {name}
      </Text>
      <Text>{time}</Text>
      {!narrow && <Text truncate>{entry.room}</Text>}
      {entry.note && !narrow && <Text fontWeight="700">{entry.note.label}</Text>}
      {clash && (
        <Flex as="span" align="center" gap="3px" fontWeight="700" color={C.red}>
          <TriangleAlert size={11} aria-hidden /> choque
        </Flex>
      )}
    </Box>
  );
}
