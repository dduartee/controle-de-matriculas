import { Box, Flex, Heading, Text } from '@chakra-ui/react';
import { Cena } from '#inicio';
import { ArrowRight, CalendarDays, Eraser, FileUp, Flag, ListChecks, type LucideIcon } from 'lucide-react';
import { curso } from '../atual.ts';
import type { Planner } from '../state/usePlanner.ts';
import { C } from '../theme.ts';
import { ImportBoletim } from './ImportBoletim.tsx';
import { plural } from '../lib/text.ts';
import { RawButton } from './ui.tsx';

/** Aba 0: diz o que é o app e leva cada pessoa ao ponto certo; quem já tem algo salvo continua ou recomeça. */
export function IntroStep({
  planner,
  onApproved,
  onUpcoming,
  onSchedule,
}: {
  planner: Planner;
  onApproved: () => void;
  onUpcoming: () => void;
  onSchedule: () => void;
}) {
  const { approved, planned } = planner.state;
  /** O que há salvo, em palavras; vazio para quem ainda não marcou nada. */
  const saved = [
    planned.size && plural(planned.size, 'escolhida', 'escolhidas'),
    approved.size && plural(approved.size, 'aprovada', 'aprovadas'),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <Box as="main" flex="1" bg="white" overflowX="clip" /* a cena pode passar da tela sem criar rolagem */>
      <Box
        maxW="1264px"
        mx="auto"
        px={{ base: '12px', md: '32px' }}
        pt={{ base: '24px', lg: '56px' }}
        pb={{ base: '24px', lg: '56px' }}
        display="grid"
        gridTemplateColumns={{ base: 'minmax(0, 1fr)', lg: 'minmax(0, 11fr) minmax(0, 9fr)' }}
        columnGap="72px"
        alignItems="center"
      >
        <Box>
          <Heading
            as="h1"
            fontSize={{ base: '28px', lg: '44px' }}
            lineHeight="1.15"
            letterSpacing="-0.02em"
            fontWeight="700"
            color={C.dark}
            textWrap="balance"
          >
            {curso.headline}
          </Heading>
          <Text
            display={{ base: saved ? 'none' : 'block', lg: 'block' }}
            /* no celular, quem volta vê as opções sem rolar */ mt="10px"
            maxW="52ch"
            fontSize={{ base: '16px', lg: '18px' }}
            lineHeight="1.5"
            color={C.muted}
          >
            Escolha as disciplinas do curso e veja como ficam seus horários.
          </Text>
          <Cena />
        </Box>
        <Box>
          <Heading as="h2" mb="10px" fontSize="14px" lineHeight="1.35" fontWeight="700" color={C.dark}>
            {saved ? 'Continuar de onde parou?' : 'Por onde você quer começar?'}
          </Heading>
          <Box borderBottomWidth="1px" borderColor={C.border}>
            {saved ? (
              <>
                {planned.size > 0 ? (
                  <Entry icon={CalendarDays} title="Ver meus horários" info={saved} onClick={onSchedule} />
                ) : (
                  <Entry icon={ListChecks} title="Escolher as próximas" info={saved} onClick={onUpcoming} />
                )}
                <Entry
                  icon={Eraser}
                  title="Limpar e recomeçar"
                  info="Apague o que está salvo neste navegador"
                  onClick={planner.requestClear}
                />
              </>
            ) : (
              <>
                <ImportBoletim
                  current={approved.size}
                  onApply={(codes, boletim) => {
                    planner.importBoletim(codes, boletim);
                    onApproved();
                  }}
                  trigger={(open) => (
                    <Entry
                      icon={FileUp}
                      title="Tenho o boletim em PDF"
                      info="Importe e confira as aprovadas"
                      onClick={open}
                    />
                  )}
                />
                <Entry
                  icon={ListChecks}
                  title="Quero marcar à mão"
                  info="Marque as disciplinas em que já passou"
                  onClick={onApproved}
                />
                <Entry
                  icon={Flag}
                  title="Estou começando o curso"
                  info="Vá direto para a escolha das disciplinas"
                  onClick={onUpcoming}
                />
              </>
            )}
          </Box>
          <Text mt="12px" fontSize="12.5px" color={C.muted}>
            Grátis e sem cadastro. Seu boletim nunca sai do seu navegador. Suas escolhas só saem se você compartilhar.
          </Text>
        </Box>
      </Box>
    </Box>
  );
}

function Entry({
  icon: Icon,
  title,
  info,
  onClick,
}: {
  icon: LucideIcon;
  title: string;
  info: string;
  onClick: () => void;
}) {
  return (
    <RawButton
      type="button"
      onClick={onClick}
      display="flex"
      alignItems="center"
      gap="14px"
      w="100%"
      minH={{ base: '68px', lg: '84px' }}
      py="12px"
      borderTopWidth="1px"
      borderColor={C.border}
      css={{ '&:hover b': { color: C.teal } }}
    >
      <Flex
        as="span"
        w="40px"
        h="40px"
        flexShrink={0}
        align="center"
        justify="center"
        rounded="10px"
        bg={C.tealSoft}
        color={C.teal}
      >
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
