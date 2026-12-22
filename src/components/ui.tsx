import type { ReactNode } from 'react';
import { Box, Button, Flex, Heading, Text, chakra, type BoxProps, type ButtonProps, type FlexProps } from '@chakra-ui/react';
import { plural } from '../lib/text.ts';
import { Check, Minus } from 'lucide-react';
import { curso, plan } from '../atual.ts';
import type { State } from '../lib/planejador.ts';
import { C, FOCUS, SHADOW, TONES, type Tone } from '../theme.ts';

export { plural };

export function Tag({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <Box as="span" display="inline-block" px="6px" py="1px" rounded="4px" fontSize="11px" fontWeight="700" {...TONES[tone]}>
      {children}
    </Box>
  );
}

export function Card(props: BoxProps) {
  return <Box w="100%" p={{ base: '14px', md: '20px' }} bg="white" rounded="12px" boxShadow={SHADOW} {...props} />;
}

/** Coluna central das etapas. */
export function Page({ children, ...rest }: FlexProps) {
  return (
    <Flex as="main" direction="column" gap={{ base: '10px', md: '16px' }} w="100%" maxW="1264px" mx="auto" px={{ base: '12px', md: '32px' }} pt={{ base: '14px', md: '24px' }} pb="40px" {...rest}>
      {children}
    </Flex>
  );
}

export function StepHeading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box>
      <Heading as="h1" fontSize={{ base: '19px', md: '25px' }} lineHeight="1.25" fontWeight="700" color={C.dark}>
        {title}
      </Heading>
      <Text mt="2px" fontSize={{ base: '13px', md: '14px' }} color={C.muted}>
        {children}
      </Text>
    </Box>
  );
}

const ACTIONS = {
  primary: { bg: C.teal, color: 'white', borderColor: C.teal, _hover: { bg: '#285E61' } },
  outline: { bg: 'white', color: C.body, borderColor: '#CBD5E0', _hover: { bg: C.subtle } },
  ghost: { bg: 'transparent', color: C.body, borderColor: 'transparent', _hover: { bg: C.subtle } },
  danger: { bg: 'white', color: C.red, borderColor: '#CBD5E0', _hover: { bg: C.redSoft } },
} satisfies Record<string, ButtonProps>;

export function Action({ look, ...rest }: { look: keyof typeof ACTIONS } & ButtonProps) {
  return (
    <Button type="button" h="38px" px="14px" gap="6px" rounded="6px" borderWidth="1px" fontSize="14px" fontWeight="500" flexShrink={0} css={{ '& svg': { width: '16px', height: '16px' } }} _focusVisible={FOCUS} {...ACTIONS[look]} {...rest} />
  );
}

/** Avança no caminho: flutua no canto enquanto a página rola e para no fim dela, sem cobrir o rodapé. Vai por último em `Page`. */
export function NextStep(props: ButtonProps) {
  return <Action look="primary" position="sticky" bottom="calc(16px + var(--nav, 0px))" zIndex="5" alignSelf="flex-end" h={{ base: '42px', lg: '48px' }} px={{ base: '16px', lg: '20px' }} rounded="full" fontSize={{ base: '14px', lg: '15px' }} fontWeight="700" boxShadow="0 6px 20px #1A202C40" {...props} />;
}

export const RawButton = chakra('button', { base: { cursor: 'pointer', textAlign: 'left', _focusVisible: FOCUS } });

export function CheckMark({ on, mixed, color, idle = '#A0AEC0' }: { on: boolean; mixed?: boolean; color: string; idle?: string }) {
  return (
    <Flex as="span" w="18px" h="18px" flexShrink={0} justify="center" align="center" rounded="4px" borderWidth="2px" borderColor={on || mixed ? color : idle} bg={on ? color : 'white'} color={on ? 'white' : color}>
      {on ? <Check size={12} strokeWidth={3} aria-hidden /> : mixed && <Minus size={12} strokeWidth={3} aria-hidden />}
    </Flex>
  );
}

export interface CourseStatus { label: string; tone: Tone }

/** Etiqueta única de situação: vermelho só para choque, âmbar só para escolhida bloqueada. */
export function courseStatus(state: State, code: string): CourseStatus {
  if (state.approved.has(code)) return { label: 'aprovada', tone: 'teal' };
  const chosen = state.planned.has(code);
  const missing = plan.missingOf(state, code);
  const clash = plan.clashesOf(state, code).length > 0;
  const parts = [
    chosen ? 'escolhida' : plan.statusOf(state, code) === 'available' && 'liberada',
    missing.length > 0 && (plan.isWaived(state, code) ? 'vai pedir quebra' : `${missing.length === 1 ? 'pré-requisito' : 'pré-requisitos'}: ${curso.namesOf(missing, 1)}`),
    clash && 'choque',
  ].filter(Boolean);
  const tone: Tone = clash ? 'red' : chosen ? (missing.length ? 'amber' : 'purple') : missing.length ? 'gray' : 'green';
  return { label: parts.join(' · '), tone };
}

/** Semana em miniatura, com os dias nas colunas como na grade; `preview` mostra tracejado onde a disciplina cairia. */
export function MiniWeek({ state, preview, days, colorOf }: { state: State; preview: string | null; days: readonly string[]; colorOf: (code: string) => string }) {
  const ghost = preview && !state.planned.has(preview) ? preview : null;
  const week = plan.analyze(state.planned);
  const next = ghost ? plan.analyze([...state.planned, ghost]) : week;
  return (
    <Box role="img" aria-label={`Semana com ${plural(week.blocks.length, 'bloco', 'blocos')}${ghost ? ` e a prévia de ${curso.nameOf(ghost)}` : ''}`} display="flex" gap="3px" flexShrink={0}>
      {/* Um horário a cada duas aulas, onde os blocos costumam começar; todos não caberiam legíveis. */}
      <Flex direction="column" gap="2px" pt="15px" pr="2px" data-mini-times>
        {curso.slots.filter((s) => s.index % 2 === 0).map((s) => (
          <Text key={s.id} h={{ base: '14px', md: '18px' }} mt={curso.opensTurno(s.index) ? '3px' : 0} fontSize="10px" lineHeight="9px" textAlign="right" color={C.muted}>
            {s.start}
          </Text>
        ))}
      </Flex>
      {days.map((day) => (
        <Flex key={day} direction="column" gap="2px" data-mini-day={day}>
          <Text fontSize="11px" lineHeight="13px" textAlign="center" color={C.muted}>
            {day}
          </Text>
          {curso.slots.map((_, g) => {
            const here = next.blocks.filter((b) => b.entry.day === day && b.g0 <= g && g <= b.g1);
            const mine = here.find((b) => b.code === ghost);
            const other = here.find((b) => b.code !== ghost);
            const clash = here.some((b) => (mine ? b === mine : true) && next.clashKeys.has(b.key));
            const color = clash ? C.red : other ? colorOf(other.code) : C.subtle;
            return (
              <Box
                key={g}
                w={{ base: '22px', md: '32px' }}
                h={{ base: '6px', md: '8px' }}
                mt={curso.opensTurno(g) ? '3px' : 0}
                rounded="2px"
                bg={mine ? (clash ? '#FED7D7' : other ? color : 'white') : color}
                border={mine ? `1.5px dashed ${clash ? C.red : C.purple}` : undefined}
                data-preview={mine ? (clash ? 'clash' : 'ok') : undefined}
              />
            );
          })}
        </Flex>
      ))}
    </Box>
  );
}
