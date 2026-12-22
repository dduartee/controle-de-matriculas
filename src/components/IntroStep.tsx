import { Box, Flex, Heading, Text } from '@chakra-ui/react';
import { ArrowRight, FileUp, Flag, ListChecks, type LucideIcon } from 'lucide-react';
import { DAYS, META } from '../lib/planner.ts';
import type { Planner } from '../state/usePlanner.ts';
import { C } from '../theme.ts';
import { ImportBoletim } from './ImportBoletim.tsx';
import { RawButton } from './ui.tsx';

/** Aba 0: diz o que é o app e leva cada pessoa ao ponto certo. */
export function IntroStep({ planner, onApproved, onUpcoming }: { planner: Planner; onApproved: () => void; onUpcoming: () => void }) {
  return (
    <Box as="main" flex="1" bg="white">
      <Box maxW="1264px" mx="auto" px={{ base: '12px', md: '32px' }} pt={{ base: '24px', lg: '56px' }} pb={{ base: '24px', lg: '56px' }} display="grid" gridTemplateColumns={{ base: 'minmax(0, 1fr)', lg: 'minmax(0, 11fr) minmax(0, 9fr)' }} columnGap="72px" alignItems="center">
        <Box>
          <Heading as="h1" fontSize={{ base: '28px', lg: '44px' }} lineHeight="1.15" letterSpacing="-0.02em" fontWeight="700" color={C.dark} textWrap="balance">
            Monte seus horários de {META.semesterLabel}
          </Heading>
          <Text mt="10px" maxW="52ch" fontSize={{ base: '16px', lg: '18px' }} lineHeight="1.5" color={C.muted}>
            Escolha as disciplinas do curso e veja como ficam seus horários.
          </Text>
          <WeekSketch />
        </Box>
        <Box>
          <Heading as="h2" mb="10px" fontSize="14px" lineHeight="1.35" fontWeight="700" color={C.dark}>
            Por onde você quer começar?
          </Heading>
          <Box borderBottomWidth="1px" borderColor={C.border}>
            <ImportBoletim
              current={planner.state.approved.size}
              onApply={(codes, boletim) => {
                planner.replaceApproved(codes, boletim);
                onApproved();
              }}
              trigger={(open) => <Entry icon={FileUp} title="Tenho o boletim em PDF" info="Importe e confira as aprovadas" onClick={open} />}
            />
            <Entry icon={ListChecks} title="Quero marcar à mão" info="Marque as disciplinas em que já passou" onClick={onApproved} />
            <Entry icon={Flag} title="Estou começando o curso" info="Vá direto para a escolha das disciplinas" onClick={onUpcoming} />
          </Box>
          <Text mt="12px" fontSize="12.5px" color={C.muted}>
            Grátis e sem cadastro. Seu boletim nunca sai do seu navegador. Suas escolhas só saem se você compartilhar.
          </Text>
        </Box>
      </Box>
    </Box>
  );
}

function Entry({ icon: Icon, title, info, onClick }: { icon: LucideIcon; title: string; info: string; onClick: () => void }) {
  return (
    <RawButton type="button" onClick={onClick} display="flex" alignItems="center" gap="14px" w="100%" minH={{ base: '68px', lg: '84px' }} py="12px" borderTopWidth="1px" borderColor={C.border} css={{ '&:hover b': { color: C.teal } }}>
      <Flex as="span" w="40px" h="40px" flexShrink={0} align="center" justify="center" rounded="10px" bg={C.tealSoft} color={C.teal}>
        <Icon size={20} aria-hidden />
      </Flex>
      <Box as="span" flex="1" minW="0">
        <Text as="b" display="block" fontSize="16px" lineHeight="1.3" fontWeight="700" color={C.dark}>
          {title}
        </Text>
        <Text as="span" color={C.muted}>
          {info}
        </Text>
      </Box>
      <Box as="span" flexShrink={0} color={C.teal}>
        <ArrowRight size={20} aria-hidden />
      </Box>
    </RawButton>
  );
}

/** Desenho, sem dados reais: [dia, primeira aula, última aula, cor, lado do choque]. */
const SKETCH: [number, number, number, string, ('left' | 'right')?][] = [
  [0, 0, 1, C.blue],
  [0, 2, 3, C.purple],
  [1, 0, 2, C.amber],
  [2, 0, 1, C.blue],
  [2, 2, 3, C.red, 'left'],
  [2, 2, 3, C.red, 'right'],
  [3, 0, 3, C.green],
  [4, 1, 2, '#78350f'],
];
/** Como na grade, há uma pausa a cada duas aulas. */
const at = (slot: number) => `calc(var(--slot) * ${slot} + var(--gap) * ${Math.floor(slot / 2)})`;

function WeekSketch() {
  return (
    <Flex role="img" aria-label="Desenho dos horários da semana com um choque na quarta" gap={{ base: '4px', lg: '6px' }} mt={{ base: '18px', lg: '28px' }} mb={{ base: '22px', lg: '0' }} css={{ '--slot': { base: '30px', lg: '52px' }, '--gap': { base: '10px', lg: '16px' } }}>
      {DAYS.map((day, d) => (
        <Box key={day} flex="1" minW="0">
          <Text h={{ base: '20px', lg: '24px' }} textAlign="center" fontSize={{ base: '12px', lg: '13px' }} fontWeight="700" color={C.muted}>
            {day}
          </Text>
          <Box position="relative" h="calc(var(--slot) * 4 + var(--gap))" bg={C.page} rounded="8px" overflow="hidden">
            {[0, 1, 2, 3].map((slot) => (
              <Box key={slot} position="absolute" insetX="0" top={at(slot)} h="var(--slot)" borderYWidth="1px" borderColor={C.border} />
            ))}
            {SKETCH.filter((b) => b[0] === d).map(([, from, to, color, side]) => (
              <Box key={`${from}${side}`} position="absolute" top={`calc(${at(from)} + 2px)`} h={`calc(${at(to)} - ${at(from)} + var(--slot) - 4px)`} left={side === 'right' ? 'calc(50% + 1px)' : '2px'} right={side === 'left' ? 'calc(50% + 1px)' : '2px'} p={{ base: '7px 6px', lg: '10px' }} rounded="6px" bg={`color-mix(in srgb, ${color} 14%, white)`} borderLeft={`3px solid ${color}`}>
                <Box h={{ base: '5px', lg: '7px' }} w="80%" rounded="3px" bg={color} />
                <Box h={{ base: '5px', lg: '7px' }} w="55%" mt={{ base: '5px', lg: '7px' }} rounded="3px" bg={color} opacity="0.35" />
              </Box>
            ))}
          </Box>
        </Box>
      ))}
    </Flex>
  );
}
