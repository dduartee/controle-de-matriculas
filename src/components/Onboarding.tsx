import { useState } from 'react';
import { Box, Flex, Heading, Text } from '@chakra-ui/react';
import { ArrowRight } from 'lucide-react';
import type { Boletim } from '../lib/boletim.ts';
import { curso, plan } from '../atual.ts';
import { C } from '../theme.ts';
import { ImportBoletim } from './ImportBoletim.tsx';
import { plural } from '../lib/text.ts';
import { Action, Card, CheckMark, RawButton, StepHeading } from './ui.tsx';

interface Props {
  onApply: (codes: string[]) => void;
  onImport: (codes: string[], boletim: Boletim) => void;
  onSkip: () => void;
}

/** Primeira visita: das disciplinas mais avançadas já cursadas deduz as aprovadas. */
export function Onboarding({ onApply, onImport, onSkip }: Props) {
  const [last, setLast] = useState<ReadonlySet<string>>(new Set());
  const [withEarlier, setWithEarlier] = useState(false);
  const { prereqs, earlier } = plan.approvedFromLast(last);
  const inferred = new Set(prereqs);
  const codes = [...new Set([...last, ...prereqs, ...(withEarlier ? earlier : [])])];

  const toggle = (code: string) => {
    const next = new Set(last);
    if (!next.delete(code)) next.add(code);
    setLast(next);
  };

  return (
    <>
      <Flex justify="space-between" align="flex-end" gap="12px" wrap="wrap">
        <StepHeading title="Até onde você já chegou no curso?">
          Marque as disciplinas dos semestres mais altos em que já passou. Os pré-requisitos delas são marcados
          automaticamente, e você confere depois.
        </StepHeading>
        <Action look="outline" onClick={onSkip}>
          Pular
        </Action>
      </Flex>

      <Card
        bg={C.tealSoft}
        display="flex"
        flexWrap="wrap"
        gap="10px 16px"
        alignItems="center"
        justifyContent="space-between"
        py="12px"
      >
        <Text flex="1 1 240px">
          <b>Tem o boletim do SIGAA em PDF?</b> Importe e as aprovadas são marcadas para você.
        </Text>
        <ImportBoletim current={0} onApply={onImport} />
      </Card>

      <Card display="flex" flexDirection="column" gap="14px">
        {curso.sems.map((sem) => (
          <Flex
            key={sem}
            as="section"
            aria-label={`${sem}º semestre`}
            direction={{ base: 'column', md: 'row' }}
            gap={{ base: '6px', md: '12px' }}
          >
            <Heading
              as="h2"
              w={{ md: '104px' }}
              flexShrink={0}
              pt={{ md: '8px' }}
              fontSize="14px"
              lineHeight="1.3"
              fontWeight="700"
              color={C.dark}
            >
              {sem}º semestre
            </Heading>
            <Box
              flex="1"
              display="grid"
              gap="6px"
              gridTemplateColumns={{ base: 'repeat(2, minmax(0, 1fr))', md: 'repeat(auto-fill, minmax(200px, 1fr))' }}
            >
              {curso.semCourses(sem).map((c) => {
                const picked = last.has(c.code);
                const on = picked || inferred.has(c.code) || (withEarlier && earlier.includes(c.code));
                return (
                  <RawButton
                    key={c.code}
                    type="button"
                    aria-pressed={picked}
                    aria-label={`${c.name}${on && !picked ? ', marcada automaticamente' : ''}`}
                    data-last={c.code}
                    data-inferred={(on && !picked) || undefined}
                    onClick={() => toggle(c.code)}
                    display="flex"
                    alignItems="center"
                    gap="8px"
                    minH="40px"
                    px="8px"
                    py="5px"
                    rounded="8px"
                    borderWidth="1.5px"
                    borderStyle={on && !picked ? 'dashed' : 'solid'}
                    borderColor={on ? C.teal : C.border}
                    bg={on ? C.tealSoft : 'white'}
                    _hover={{ borderColor: C.teal }}
                  >
                    <CheckMark on={picked} color={C.teal} />
                    <Text as="span" minW="0" fontSize="13px" lineHeight="1.25" color={C.dark} overflowWrap="anywhere">
                      {c.name}
                      {c.optional && (
                        <Text as="span" color={C.muted}>
                          {' '}
                          (optativa)
                        </Text>
                      )}
                    </Text>
                  </RawButton>
                );
              })}
            </Box>
          </Flex>
        ))}
      </Card>

      <Card
        position="sticky"
        bottom="calc(8px + var(--nav, 0px))"
        zIndex="5"
        borderWidth="1px"
        borderColor="#B2F5EA"
        boxShadow="0 4px 16px #00000026"
        display="flex"
        flexWrap="wrap"
        gap="10px 20px"
        alignItems="center"
        py="12px"
      >
        <Box flex="1 1 260px" fontSize="13px">
          <Text role="status" fontSize="14px" color={C.dark}>
            {last.size === 0 ? (
              'Nenhuma marcada. Está começando o curso? Toque em Pular.'
            ) : (
              <>
                <b>{plural(codes.length, 'aprovada', 'aprovadas')}</b>: {last.size} que você marcou
                {codes.length > last.size && ` e ${plural(codes.length - last.size, 'automática', 'automáticas')}`}
              </>
            )}
          </Text>
          {earlier.length > 0 && (
            <RawButton
              type="button"
              role="checkbox"
              aria-checked={withEarlier}
              onClick={() => setWithEarlier(!withEarlier)}
              display="flex"
              alignItems="flex-start"
              gap="8px"
              mt="6px"
              rounded="4px"
            >
              <CheckMark on={withEarlier} color={C.teal} />
              <span>
                Também passei{' '}
                {earlier.length === 1 ? 'na outra disciplina' : `nas outras ${earlier.length} disciplinas`} dos
                semestres anteriores{withEarlier && ' (com borda tracejada)'}
              </span>
            </RawButton>
          )}
        </Box>
        <Action look="primary" disabled={last.size === 0} onClick={() => onApply(codes)}>
          Continuar <ArrowRight aria-hidden />
        </Action>
      </Card>
    </>
  );
}
