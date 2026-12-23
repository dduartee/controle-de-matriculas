import { useState } from 'react';
import { Box, Flex, Heading, Text } from '@chakra-ui/react';
import { ArrowRight, ChevronDown, Eraser } from 'lucide-react';
import { curso, plan } from '../atual.ts';
import type { Planner } from '../state/usePlanner.ts';
import { C } from '../theme.ts';
import { ImportBoletim } from './ImportBoletim.tsx';
import { Onboarding } from './Onboarding.tsx';
import { plural } from '../lib/text.ts';
import { Action, Card, CheckMark, NextStep, Page, RawButton, StepHeading } from './ui.tsx';

export function ApprovedStep({ planner, onNext }: { planner: Planner; onNext: () => void }) {
  const { approved, planned } = planner.state;
  const expected = [...approved].filter((c) => plan.isExpected(planner.state, c)).length;
  const optional = [...approved].filter(curso.isOptional).length;
  const empty = approved.size === 0 && planned.size === 0;
  // Só abre vazio; desmarcar a última disciplina na lista não traz a pergunta de volta.
  const [asking, setAsking] = useState(empty);
  const leave = (action?: () => void) => {
    action?.();
    setAsking(false);
    window.scrollTo(0, 0);
  };
  if (asking && empty)
    return (
      <Page>
        <Onboarding
          onApply={(codes) => leave(() => planner.approveAll(codes))}
          onImport={(codes, boletim) => leave(() => planner.importBoletim(codes, boletim))}
          onSkip={() => leave()}
        />
      </Page>
    );
  return (
    <Page>
      <Flex justify="space-between" align="flex-end" gap="12px" wrap="wrap">
        <StepHeading title={`${planner.name && `Olá, ${planner.name}! `}Em quais disciplinas você já passou?`}>
          Marque o semestre inteiro ou abra para escolher. Os pré-requisitos são marcados junto.{' '}
          {approved.size - optional} de {curso.required.length} aprovadas
          {optional > 0 && ` e ${plural(optional, 'optativa', 'optativas')}`}
          {expected > 0 && (
            <>
              ,{' '}
              <Text as="span" color={C.blue} fontWeight="700">
                {expected} ainda em curso
              </Text>
            </>
          )}
          .
        </StepHeading>
        <Flex gap="8px" wrap="wrap">
          <ImportBoletim current={approved.size} onApply={planner.importBoletim} />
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
        </Flex>
      </Flex>

      <Card p={{ base: '4px 12px', md: '6px 20px' }}>
        {curso.sems.map((sem) => (
          <Semester key={sem} planner={planner} sem={sem} />
        ))}
      </Card>
      <NextStep onClick={onNext}>
        Ver próximas <ArrowRight aria-hidden />
      </NextStep>
    </Page>
  );
}

/** Aberto só enquanto o semestre está começado e incompleto; a caixinha marca todas, o resto da linha abre e fecha. */
function Semester({ planner, sem }: { planner: Planner; sem: number }) {
  // Abrir ou fechar à mão vale até o semestre completar ou deixar de estar completo.
  const [manual, setManual] = useState<{ open: boolean; all: boolean } | null>(null);
  const { state } = planner;
  const list = curso.semCourses(sem);
  const done = list.filter((c) => state.approved.has(c.code));
  const required = list.filter((c) => !c.optional);
  const n = done.filter((c) => !c.optional).length; // optativas não completam o semestre
  const all = n === required.length;
  const open = manual?.all === all ? manual.open : done.length > 0 && !all;
  const gaps = done.filter((c) => plan.missingOf(state, c.code).length).length;
  const ongoing = done.filter((c) => plan.isExpected(state, c.code)).length;
  return (
    <Box
      as="section"
      aria-label={`${sem}º semestre`}
      borderTopWidth={sem === curso.sems[0] ? 0 : '1px'}
      borderColor={C.border}
    >
      <Flex align="center">
        <RawButton
          type="button"
          aria-pressed={all ? true : n ? 'mixed' : false}
          aria-label={`${sem}º semestre, ${n} de ${required.length} aprovadas`}
          title={all ? 'Desmarcar o semestre' : 'Marcar o semestre inteiro'}
          onClick={() => planner.toggleSemester(sem)}
          display="flex"
          alignItems="center"
          justifyContent="center"
          w="44px"
          h="48px"
          ml="-12px"
          flexShrink={0}
          rounded="8px"
        >
          <CheckMark on={all} mixed={n > 0} color={C.teal} />
        </RawButton>
        <RawButton
          type="button"
          aria-expanded={open}
          aria-label={`${open ? 'Fechar' : 'Abrir'} disciplinas do ${sem}º`}
          onClick={() => setManual({ open: !open, all })}
          display="flex"
          alignItems="center"
          gap={{ base: '8px', md: '16px' }}
          flex="1"
          minW="0"
          minH="48px"
          rounded="8px"
        >
          <Heading as="h2" fontSize="16px" lineHeight="1.3" fontWeight="700" color={C.dark} whiteSpace="nowrap">
            {sem}º semestre
          </Heading>
          <Text as="span" fontSize="13px" color={C.muted} whiteSpace="nowrap">
            {n} de {required.length}
          </Text>
          <Flex as="span" gap="4px" wrap="wrap" minW="0">
            {ongoing > 0 && (
              <Text as="span" fontSize="12px" color={C.blue}>
                {ongoing} em curso
              </Text>
            )}
            {gaps > 0 && (
              <Text as="span" fontSize="12px" fontWeight="700" color={C.amber}>
                ⚠ falta pré-requisito
              </Text>
            )}
          </Flex>
          <ChevronDown
            size={18}
            color={C.muted}
            aria-hidden
            style={{ marginLeft: 'auto', flexShrink: 0, transform: open ? 'rotate(180deg)' : undefined }}
          />
        </RawButton>
      </Flex>
      {open && (
        <Box
          display="grid"
          gap="8px"
          pt="4px"
          pb="16px"
          gridTemplateColumns={{ base: 'repeat(2, minmax(0, 1fr))', md: 'repeat(auto-fill, minmax(200px, 1fr))' }}
        >
          {list.map((c) => {
            const on = planner.state.approved.has(c.code);
            const entry = planner.state.boletim.get(c.code);
            const expected = plan.isExpected(planner.state, c.code);
            const accent = expected ? C.blue : C.teal;
            const missing = on ? plan.missingOf(planner.state, c.code) : [];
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
                  <Text
                    as="span"
                    display="block"
                    fontSize="13px"
                    lineHeight="1.3"
                    fontWeight="600"
                    color={C.dark}
                    overflowWrap="anywhere"
                  >
                    {c.name}
                  </Text>
                  {c.optional && (
                    <Text as="span" display="block" fontSize="12px" color={C.muted}>
                      Optativa
                    </Text>
                  )}
                  {entry && (on || entry.ongoing) && (
                    <Text as="span" display="block" mt="2px" fontSize="12px" color={entry.ongoing ? C.blue : '#285E61'}>
                      {[entry.term, entry.ongoing && 'em curso'].filter(Boolean).join(' · ')}
                    </Text>
                  )}
                  {missing.length > 0 && (
                    <Text as="span" display="block" fontSize="12px" fontWeight="700" color={C.amber}>
                      ⚠ {missing.length === 1 ? 'falta' : 'faltam'} {curso.namesOf(missing)}
                    </Text>
                  )}
                </Box>
              </RawButton>
            );
          })}
        </Box>
      )}
    </Box>
  );
}
