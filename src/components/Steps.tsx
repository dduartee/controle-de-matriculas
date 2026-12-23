import { Fragment } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { Check, House } from 'lucide-react';
import { plan } from '../atual.ts';
import type { State } from '../lib/planejador.ts';
import { C, STEPS_H } from '../theme.ts';
import { plural } from '../lib/text.ts';
import { RawButton } from './ui.tsx';

export type Step = 0 | 1 | 2 | 3;

interface StepInfo {
  n: Step;
  title: string;
  info: string;
  done: boolean;
  alert?: string;
}

/** Feita = tem o que a etapa pede, não só visitada; quem começa o curso não tem aprovadas e passa ao escolher. O fim fecha ao abrir a grade sem avisos graves. */
function stepsOf(state: State, step: Step): StepInfo[] {
  const warnings = plan.warningsOf(state);
  const clashes = warnings.filter((w) => w.kind === 'clash').length;
  const blocked = warnings.filter((w) => w.kind === 'prereq').length;
  const problems = [clashes && plural(clashes, 'choque', 'choques'), blocked && `${blocked} sem pré-requisito`].filter(
    Boolean,
  );
  const { approved, planned } = state;
  return [
    { n: 0, title: 'Início', info: 'o que é', done: step > 0 || approved.size + planned.size > 0 },
    {
      n: 1,
      title: 'Aprovadas',
      info: plural(approved.size, 'aprovada', 'aprovadas'),
      done: approved.size + planned.size > 0,
    },
    { n: 2, title: 'Próximas', info: plural(planned.size, 'escolhida', 'escolhidas'), done: planned.size > 0 },
    {
      n: 3,
      title: 'Horários',
      info: problems.join(' · ') || (planned.size ? 'sem choques' : 'nada ainda'),
      done: step === 3 && planned.size > 0 && !problems.length,
      alert: clashes ? C.red : blocked ? C.amber : undefined,
    },
  ];
}

/** As etapas como um caminho que se preenche: faixa presa no topo no computador, flutuante embaixo abaixo de 1024 px. */
export function Steps({ state, step, onStep }: { state: State; step: Step; onStep: (s: Step) => void }) {
  const steps = stepsOf(state, step);
  return (
    <Box
      as="nav"
      aria-label="Etapas"
      position={{ base: 'fixed', lg: 'sticky' }}
      zIndex="10"
      top={{ lg: '0' }}
      bottom={{ base: 'calc(12px + env(safe-area-inset-bottom))', lg: 'auto' }}
      insetX={{ base: '12px', lg: 'auto' }}
      mx={{ base: 'auto', lg: '0' }}
      maxW={{ base: '460px', lg: 'none' }}
      bg="white"
      rounded={{ base: '20px', lg: '0' }}
      borderWidth={{ base: '1px', lg: '0 0 1px' }}
      borderColor={C.border}
      boxShadow={{ base: '0 8px 24px #1A202C33', lg: '0 2px 6px #0000000A' }}
    >
      <Flex
        align="center"
        maxW="1264px"
        mx="auto"
        h={{ lg: `${STEPS_H - 1}px` }}
        p={{ base: '5px', lg: '0 20px' }}
        gap={{ base: '2px', lg: '8px' }}
      >
        {steps.map((s, i) => {
          const on = s.n === step;
          const reached = i > 0 && steps[i - 1].done;
          const line = reached ? C.teal : '#CBD5E0';
          const color = s.alert ?? (s.done || on ? C.teal : C.muted);
          const full = s.done || !!s.alert;
          return (
            <Fragment key={s.n}>
              {i > 0 && (
                <Box
                  display={{ base: 'none', lg: 'block' }}
                  flex="1"
                  h="2px"
                  rounded="full"
                  bg={line}
                  transition="background .2s"
                />
              )}
              <RawButton
                type="button"
                aria-label={`${s.title}, ${s.info}${s.done ? ', etapa feita' : ''}`}
                aria-current={on ? 'step' : undefined}
                data-done={s.done || undefined}
                onClick={() => onStep(s.n)}
                position="relative"
                display="flex"
                flexDirection={{ base: 'column', lg: 'row' }}
                alignItems="center"
                gap={{ base: '3px', lg: '10px' }}
                flex={{ base: '1', lg: 'none' }}
                minW="0"
                h={{ base: '52px', lg: '48px' }}
                pt={{ base: '4px', lg: '0' }}
                px={{ lg: '12px' }}
                rounded={{ base: '15px', lg: '10px' }}
                bg={on ? C.tealSoft : 'transparent'}
                _hover={on ? undefined : { bg: C.page }}
              >
                {/* No celular a linha liga os círculos, por cima do fundo de cada aba. */}
                {i > 0 && (
                  <Box
                    display={{ base: 'block', lg: 'none' }}
                    position="absolute"
                    zIndex="1"
                    top="16px"
                    right="calc(50% + 17px)"
                    w="calc(100% - 32px)"
                    h="2px"
                    rounded="full"
                    bg={line}
                  />
                )}
                <Flex
                  as="span"
                  w="26px"
                  h="26px"
                  flexShrink={0}
                  align="center"
                  justify="center"
                  rounded="full"
                  borderWidth="2px"
                  borderColor={full || on ? color : '#A0AEC0'}
                  bg={full ? color : 'white'}
                  color={full ? 'white' : color}
                  fontSize="13px"
                  lineHeight="1"
                  fontWeight="700"
                >
                  {s.alert ? (
                    '!'
                  ) : s.done ? (
                    <Check size={15} strokeWidth={3} aria-hidden />
                  ) : s.n === 0 ? (
                    <House size={13} strokeWidth={2.6} aria-hidden />
                  ) : (
                    s.n
                  )}
                </Flex>
                <Box as="span" minW="0" textAlign={{ base: 'center', lg: 'left' }}>
                  <Text
                    as="span"
                    display="block"
                    fontSize={{ base: '12px', lg: '14px' }}
                    lineHeight="1.2"
                    fontWeight={on ? '700' : '500'}
                    color={on ? C.teal : C.body}
                    whiteSpace="nowrap"
                  >
                    {s.title}
                  </Text>
                  <Text
                    as="span"
                    display={{ base: 'none', lg: 'block' }}
                    fontSize="12px"
                    lineHeight="1.3"
                    color={s.alert ?? C.muted}
                    whiteSpace="nowrap"
                  >
                    {s.info}
                  </Text>
                </Box>
              </RawButton>
            </Fragment>
          );
        })}
      </Flex>
    </Box>
  );
}
