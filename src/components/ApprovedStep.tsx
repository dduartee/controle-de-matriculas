import { useState } from 'react';
import { Box, Flex, Heading, Progress, Text } from '@chakra-ui/react';
import { ArrowRight, Eraser } from 'lucide-react';
import { COURSES, SEMS, isExpected, missingOf, namesOf, semCourses } from '../lib/planner.ts';
import type { Planner } from '../state/usePlanner.ts';
import { C } from '../theme.ts';
import { ImportBoletim } from './ImportBoletim.tsx';
import { Onboarding } from './Onboarding.tsx';
import { Action, Card, CheckMark, Page, RawButton, StepHeading } from './ui.tsx';

export function ApprovedStep({ planner, onNext }: { planner: Planner; onNext: () => void }) {
  const { approved, planned } = planner.state;
  const expected = [...approved].filter((c) => isExpected(planner.state, c)).length;
  const empty = approved.size === 0 && planned.size === 0;
  // Só abre vazio; desmarcar a última disciplina na lista não traz a pergunta de volta.
  const [asking, setAsking] = useState(empty);
  const next = (
    <Action look="primary" onClick={onNext}>
      Ver próximas <ArrowRight aria-hidden />
    </Action>
  );
  const leave = (action?: () => void) => {
    action?.();
    setAsking(false);
    window.scrollTo(0, 0);
  };
  if (asking && empty)
    return (
      <Page>
        <Onboarding onApply={(codes) => leave(() => planner.approveAll(codes))} onImport={(codes, boletim) => leave(() => planner.replaceApproved(codes, boletim))} onSkip={() => leave()} />
      </Page>
    );
  return (
    <Page>
      <Flex justify="space-between" align="flex-end" gap="12px" wrap="wrap">
        <StepHeading title="Em quais disciplinas você já passou?">
          Marcar uma disciplina marca também os pré-requisitos dela. {approved.size} de {COURSES.length} aprovadas{expected > 0 && <>, <Text as="span" color={C.blue} fontWeight="700">{expected} ainda em curso</Text></>}.
        </StepHeading>
        <Flex gap="8px" wrap="wrap">
          <ImportBoletim current={approved.size} onApply={planner.replaceApproved} />
          {(approved.size > 0 || planned.size > 0) && (
            <Action
              look="ghost"
              onClick={() => {
                planner.requestClear();
                setAsking(true); // vale quando a limpeza for confirmada
              }}
            >
              <Eraser aria-hidden /> Limpar
            </Action>
          )}
          {next}
        </Flex>
      </Flex>

      <Card role="group" aria-label="Aprovar semestre inteiro" display="flex" flexWrap="wrap" gap="8px" alignItems="center" py="12px">
        <Text fontWeight="500" mr="4px">
          Aprovar semestre:
        </Text>
        {SEMS.map((sem) => {
          const list = semCourses(sem);
          const n = list.filter((c) => approved.has(c.code)).length;
          const all = n === list.length;
          return (
            <RawButton
              key={sem}
              type="button"
              aria-pressed={all ? true : n ? 'mixed' : false}
              aria-label={`${sem}º semestre, ${n} de ${list.length} aprovadas`}
              onClick={() => planner.toggleSemester(sem)}
              minW="44px"
              h="36px"
              px="8px"
              textAlign="center"
              rounded="6px"
              borderWidth="1.5px"
              fontWeight="700"
              borderColor={n ? C.teal : '#CBD5E0'}
              bg={all ? C.teal : n ? C.tealSoft : 'white'}
              color={all ? 'white' : n ? C.teal : C.muted}
            >
              {sem}º
            </RawButton>
          );
        })}
      </Card>

      {SEMS.map((sem) => (
        <Semester key={sem} planner={planner} sem={sem} />
      ))}
      <Flex justify="flex-end">{next}</Flex>
    </Page>
  );
}

function Semester({ planner, sem }: { planner: Planner; sem: number }) {
  const list = semCourses(sem);
  const n = list.filter((c) => planner.state.approved.has(c.code)).length;
  return (
    <Card as="section" aria-label={`${sem}º semestre`} display="flex" flexDirection={{ base: 'column', md: 'row' }} gap={{ base: '10px', md: '24px' }}>
      <Box w={{ base: '100%', md: '150px' }} flexShrink={0}>
        <Heading as="h2" fontSize="17px" lineHeight="1.3" fontWeight="700" color={C.dark}>
          {sem}º semestre
        </Heading>
        <Progress.Root value={(n / list.length) * 100} my="6px" aria-label={`Aprovadas no ${sem}º semestre`}>
          <Progress.Track h="6px" bg={C.subtle} rounded="full" boxShadow="none">
            <Progress.Range bg={n === list.length ? C.green : C.teal} />
          </Progress.Track>
        </Progress.Root>
        <Text fontSize="13px" color={C.muted}>
          {n} de {list.length} aprovadas
        </Text>
      </Box>
      <Box flex="1" display="grid" gap="8px" gridTemplateColumns={{ base: 'repeat(2, minmax(0, 1fr))', md: 'repeat(auto-fill, minmax(168px, 1fr))' }}>
        {list.map((c) => {
          const on = planner.state.approved.has(c.code);
          const entry = planner.state.boletim.get(c.code);
          const expected = isExpected(planner.state, c.code);
          const accent = expected ? C.blue : C.teal;
          const missing = on ? missingOf(planner.state, c.code) : [];
          return (
            <RawButton
              key={c.code}
              type="button"
              aria-pressed={on}
              data-course={c.code}
              data-expected={expected || undefined}
              onClick={() => planner.toggleApproved(c.code)}
              display="flex"
              alignItems="flex-start"
              gap="8px"
              p="9px"
              rounded="8px"
              borderWidth="1.5px"
              borderStyle={expected ? 'dashed' : 'solid'}
              borderColor={missing.length ? C.amber : on ? accent : C.border}
              bg={expected ? '#EBF8FF' : on ? C.tealSoft : 'white'}
              _hover={{ borderColor: missing.length ? C.amber : accent }}
            >
              <CheckMark on={on} color={accent} />
              <Box as="span" minW="0">
                <Text as="span" display="block" fontSize="13px" lineHeight="1.3" fontWeight="600" color={C.dark} overflowWrap="anywhere">
                  {c.name}
                </Text>
                {entry && (on || entry.ongoing) && (
                  <Text as="span" display="block" mt="2px" fontSize="12px" color={entry.ongoing ? C.blue : '#285E61'}>
                    {[entry.term, entry.ongoing && 'matriculado'].filter(Boolean).join(' · ')}
                  </Text>
                )}
                {missing.length > 0 && (
                  <Text as="span" display="block" fontSize="12px" fontWeight="700" color={C.amber}>
                    ⚠ falta {namesOf(missing)}
                  </Text>
                )}
              </Box>
            </RawButton>
          );
        })}
      </Box>
    </Card>
  );
}
