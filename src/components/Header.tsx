import { Box, Flex, Link, Text } from '@chakra-ui/react';
import { META, warningsOf, type State } from '../lib/planner.ts';
import { C, FOCUS, HEADER_H } from '../theme.ts';
import { Logo } from './Logo.tsx';
import { RawButton, plural } from './ui.tsx';

export type Step = 1 | 2 | 3;

export const REPO = 'https://github.com/dduartee/controle-de-matriculas';
/** Marca do GitHub (bootstrap-icons, MIT); o lucide não traz logotipos. */
const GITHUB =
  'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8';

/** Nome, etapas e GitHub numa barra só; abaixo de 1024 px as etapas descem para a segunda linha. */
export function Header({ state, step, onStep }: { state: State; step: Step; onStep: (s: Step) => void }) {
  return (
    <Box as="header" bg="white" borderBottomWidth="1px" borderColor={C.border} h={{ lg: `${HEADER_H}px` }}>
      <Flex h="100%" maxW="1264px" mx="auto" px={{ base: '12px', md: '32px' }} align="center" justify="space-between" columnGap={{ base: '8px', lg: '12px' }} wrap={{ base: 'wrap', lg: 'nowrap' }}>
        <Box w={{ base: '34px', md: '40px' }} h={{ base: '34px', md: '40px' }} flexShrink={0} color={C.teal}>
          <Logo />
        </Box>
        <Box flex="1" minW="0" py={{ base: '8px', lg: '0' }}>
          <Text fontSize={{ base: '16px', md: '18px' }} lineHeight="1.25" fontWeight="500" letterSpacing="-0.01em" color={C.dark}>
            Controle e <s>Automação</s> de Matrículas
          </Text>
          <Text fontSize="12px" color={C.muted}>
            {META.semesterLabel} · Projeto independente
          </Text>
        </Box>
        <Steps state={state} step={step} onStep={onStep} />
        <Link order={{ base: 2, lg: 3 }} href={REPO} target="_blank" rel="noreferrer" aria-label="Ver código-fonte no GitHub" title="Ver código-fonte no GitHub" w="44px" h="44px" mr="-12px" flexShrink={0} justifyContent="center" color={C.body} rounded="8px" _hover={{ bg: C.subtle }} _focusVisible={FOCUS}>
          <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
            <path d={GITHUB} />
          </svg>
        </Link>
      </Flex>
    </Box>
  );
}

function Steps({ state, step, onStep }: { state: State; step: Step; onStep: (s: Step) => void }) {
  const warnings = warningsOf(state);
  const clashes = warnings.filter((w) => w.kind === 'clash').length;
  const blocked = warnings.filter((w) => w.kind === 'prereq').length;
  const problems = [clashes && plural(clashes, 'choque', 'choques'), blocked && `${blocked} sem pré-requisito`].filter(Boolean);
  const steps: { n: Step; title: string; info: string; color?: string }[] = [
    { n: 1, title: 'Aprovadas', info: plural(state.approved.size, 'aprovada', 'aprovadas') },
    { n: 2, title: 'Próximas', info: plural(state.planned.size, 'escolhida', 'escolhidas') },
    { n: 3, title: 'Grade e caminho', info: problems.join(' · ') || (state.planned.size ? 'sem choques' : 'vazia'), color: clashes ? C.red : blocked ? C.amber : undefined },
  ];
  return (
    <Flex as="nav" aria-label="Etapas" order={{ base: 3, lg: 2 }} w={{ base: '100%', lg: 'auto' }} minH={{ base: '52px', lg: '100%' }} alignSelf="stretch" justify="space-between" gap={{ base: '0', lg: '4px' }}>
      {steps.map((s) => {
        const on = s.n === step;
        return (
          <RawButton key={s.n} type="button" display="flex" flexDirection="column" justifyContent="center" flex={{ base: s.n === 3 ? '1 1 auto' : '1 0 auto', lg: 'none' }} alignItems={{ base: 'center', lg: 'flex-start' }} minW="0" px={{ base: '2px', lg: '14px' }} textAlign={{ base: 'center', lg: 'left' }} borderBottom="3px solid" borderTop="3px solid transparent" borderBottomColor={on ? C.teal : 'transparent'} _hover={{ bg: C.page }} aria-current={on ? 'step' : undefined} onClick={() => onStep(s.n)}>
            <Text as="span" fontSize={{ base: '13px', md: '14px' }} fontWeight={on ? '700' : '500'} color={on ? C.teal : C.body} whiteSpace="nowrap">
              {s.n}. {s.title}
            </Text>
            <Text as="span" fontSize={{ base: '11px', md: '12px' }} color={s.color ?? C.muted}>
              {s.info}
            </Text>
          </RawButton>
        );
      })}
    </Flex>
  );
}
