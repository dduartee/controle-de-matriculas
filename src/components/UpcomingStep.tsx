import { useEffect, useState, type ReactNode } from 'react';
import { Box, Drawer, Flex, Input, NativeSelect, Portal, Text, useMediaQuery } from '@chakra-ui/react';
import { ArrowRight, SlidersHorizontal, Target, X } from 'lucide-react';
import { curso, plan } from '../atual.ts';
import { DAYS } from '../campi/types.ts';
import { entryText, type Filter } from '../lib/planejador.ts';
import type { Planner } from '../state/usePlanner.ts';
import { C, FOCUS, HEADER_H, SHADOW, STEPS_H, planColor } from '../theme.ts';
import { Board, type LineStyle } from './Board.tsx';
import { CourseDetails } from './CourseDetails.tsx';
import { plural } from '../lib/text.ts';
import { courseStatus } from './courseStatus.ts';
import { Action, CheckMark, MiniWeek, NextStep, Page, RawButton, StepHeading, Tag } from './ui.tsx';

export type UpcomingView = Filter & { goal: string };

interface Props {
  planner: Planner;
  view: UpcomingView;
  onView: (v: UpcomingView) => void;
  onSchedule: () => void;
}

export function UpcomingStep({ planner, view, onView, onSchedule }: Props) {
  const { state } = planner;
  // Gaveta ao lado só quando sobra espaço; com linhas a partir de 768px.
  const [wide, lined] = useMediaQuery(['(min-width: 1200px)', '(min-width: 768px)'], { ssr: false });
  const [selectedRaw, setSelected] = useState<string | null>(null);
  const [hot, setHot] = useState<string | null>(null);

  const isRemaining = (code: string | null) => !!code && curso.byCode.has(code) && !state.approved.has(code);
  const selected = isRemaining(selectedRaw) ? selectedRaw : null;
  const goal = isRemaining(view.goal) ? view.goal : '';
  const remaining = curso.courses.filter((c) => !state.approved.has(c.code));
  const found = remaining.filter((c) => plan.matches(state, c, view));
  const filtering = !!view.text || !!view.turno;

  // Quem acende a cadeia: o mouse ou o teclado, depois a gaveta aberta, depois o objetivo.
  const lit = lined ? (hot ?? selected) : null;
  const root = lit ?? (goal || null);
  const before = root ? curso.ancestorsOf(root) : null;
  const after = lit ? curso.descendantsOf(lit) : null;
  const inChain = (code: string) => !root || code === root || before!.has(code) || !!after?.has(code);

  const line = (from: string, to: string, co: boolean): LineStyle | null => {
    if (!root) return null;
    if (co)
      return from === root || to === root
        ? { color: C.muted, width: 1.8 }
        : { color: C.line, width: 1.2, opacity: 0.2 };
    if (before!.has(from) && (to === root || before!.has(to))) return { color: C.blue, width: 2.2 };
    if (after?.has(to) && (from === root || after.has(from))) return { color: C.teal, width: 2.2 };
    return { color: C.line, width: 1.2, opacity: 0.2 };
  };

  useEffect(() => {
    if (!selected || !wide) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, wide]);

  const card = (code: string) => {
    const c = curso.byCode.get(code)!;
    const chosen = state.planned.has(code);
    const blocked = plan.missingOf(state, code).length > 0;
    const status = courseStatus(state, code);
    const accent = blocked ? C.amber : C.purple;
    const edge =
      code === root
        ? C.dark
        : root && before!.has(code)
          ? C.blue
          : after?.has(code)
            ? C.teal
            : chosen
              ? accent
              : C.border;
    const strong = chosen || (!!root && inChain(code));
    const faded = !inChain(code);
    return (
      <Box
        key={code}
        data-card={code}
        data-faded={faded || undefined}
        position="relative"
        bg="white"
        rounded="8px"
        boxShadow={SHADOW}
        // No cartão inteiro, para a caixinha também manter a cadeia acesa.
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHot(code)}
        onPointerLeave={() => setHot(null)}
        onFocus={(e) => e.target.matches(':focus-visible') && setHot(code)}
        onBlur={() => setHot(null)}
      >
        <Box h="100%" opacity={faded ? 0.3 : 1} transition="opacity .12s">
          <RawButton
            type="button"
            aria-label={`${c.name}, ${status.label}. Ver detalhes`}
            aria-expanded={selected === code}
            onClick={() => setSelected(code)}
            display="flex"
            flexDirection="column"
            alignItems="flex-start"
            gap="3px"
            w="100%"
            h="100%"
            p={{ base: '7px 8px', md: '9px' }}
            rounded="8px"
            bg={chosen ? (blocked ? C.amberSoft : C.purpleSoft) : 'white'}
            boxShadow={`inset 0 0 0 ${strong ? 2 : 1}px ${edge}`}
          >
            <Text
              as="span"
              fontSize="13px"
              lineHeight="1.3"
              fontWeight="700"
              color={C.dark}
              pr="24px"
              overflowWrap="anywhere"
            >
              {c.name}
            </Text>
            <Text as="span" fontSize="11.5px" color={C.muted}>
              {c.optional && 'Optativa · '}
              {c.hasSchedule
                ? c.schedule.map((e, i) => (
                    <Text as="span" display="block" key={i}>
                      {entryText(e)}
                    </Text>
                  ))
                : 'sem horário'}
            </Text>
            <Box as="span" mt="auto" pt="2px">
              {/* Liberada é o normal: só o que pede atenção ganha etiqueta. */}
              {status.tone !== 'green' && <Tag tone={status.tone}>{status.label}</Tag>}
            </Box>
          </RawButton>
          <RawButton
            type="button"
            aria-pressed={chosen}
            aria-label={chosen ? `Tirar ${c.name} dos horários` : `Escolher ${c.name}`}
            onClick={() => planner.togglePlanned(code)}
            position="absolute"
            top="0"
            right="0"
            p={{ base: '11px', md: '9px' }}
            rounded="8px"
          >
            <CheckMark on={chosen} color={accent} />
          </RawButton>
        </Box>
      </Box>
    );
  };

  const openFirst = () => {
    const first = rows[0]?.codes[0];
    if (!first) return;
    setSelected(first);
    document.querySelector(`[data-card="${first}"]`)?.scrollIntoView({ block: 'center' });
  };

  const rows = curso.sems
    .map((sem) => ({
      sem,
      codes: found
        .filter((c) => c.semester === sem)
        .map((c) => c.code)
        .sort(curso.byUpcoming),
    }))
    .filter((r) => r.codes.length)
    .map((r) =>
      view.show === 'all' && !filtering ? r : { ...r, note: plural(r.codes.length, 'disciplina', 'disciplinas') },
    );

  const details = selected && (
    <CourseDetails
      key={selected}
      planner={planner}
      code={selected}
      goal={goal}
      showWeek={!wide}
      onSelect={setSelected}
      onGoal={(g) => onView({ ...view, goal: g, show: g ? 'all' : view.show })}
      onSchedule={onSchedule}
      closeButton={
        <RawButton type="button" aria-label="Fechar detalhes" p="6px" rounded="6px" onClick={() => setSelected(null)}>
          <X size={20} aria-hidden />
        </RawButton>
      }
    />
  );
  const side = wide && !!details;

  return (
    <Flex align="stretch" flex="1">
      <Page flex="1" minW="0" mx={side ? '0' : 'auto'} maxW={side ? 'none' : '1264px'}>
        <StepHeading
          title={
            planner.name
              ? `${planner.name}, o que você vai pegar em ${curso.semesterLabel}?`
              : `O que você quer cursar em ${curso.semesterLabel}?`
          }
        >
          Marque as que quer cursar. Clique no nome para ver os detalhes.
        </StepHeading>

        <WeekBar planner={planner} preview={wide ? (hot ?? selected) : hot} />

        <Toolbar planner={planner} view={view} goal={goal} onView={onView} onEnter={openFirst} />
        {filtering && (
          <Text role="status" fontSize="13px" color={C.muted}>
            {found.length
              ? `${plural(found.length, 'disciplina encontrada', 'disciplinas encontradas')}.`
              : 'Nenhuma disciplina com esses filtros.'}
            {found.length > 0 && view.text && ' Enter abre a primeira.'}
          </Text>
        )}
        {goal && <GoalNote planner={planner} goal={goal} onClear={() => onView({ ...view, goal: '' })} />}

        {remaining.length === 0 ? (
          <Text py="20px">Tudo aprovado. Não falta nenhuma disciplina.</Text>
        ) : (
          rows.length > 0 && <Board label="Disciplinas restantes por semestre" rows={rows} card={card} line={line} />
        )}
        {lined && rows.length > 0 && (
          <Flex visibility={root ? 'visible' : 'hidden'} gap="16px" wrap="wrap" fontSize="12px" color={C.muted}>
            <Key color={C.blue}>pré-requisitos</Key>
            <Key color={C.teal}>dependentes</Key>
            <Key color={C.muted} dashed>
              co-requisito
            </Key>
          </Flex>
        )}
        <NextStep onClick={onSchedule}>
          Ver horários <ArrowRight aria-hidden />
        </NextStep>
      </Page>

      {side && (
        <Box
          as="aside"
          aria-label="Detalhes da disciplina"
          w="380px"
          flexShrink={0}
          bg="white"
          borderLeftWidth="1px"
          borderColor={C.border}
          boxShadow="-8px 0 24px #00000014"
        >
          <Box position="sticky" top={`${STEPS_H}px`} h={`calc(100vh - ${HEADER_H + STEPS_H}px)`}>
            {details}
          </Box>
        </Box>
      )}
      {!wide && (
        <Drawer.Root
          open={!!details}
          placement={lined ? 'end' : 'bottom'}
          onOpenChange={(d) => !d.open && setSelected(null)}
        >
          <Portal>
            <Drawer.Backdrop />
            <Drawer.Positioner>
              <Drawer.Content
                bg="white"
                maxH={lined ? '100dvh' : '88dvh'}
                maxW={lined ? '400px' : undefined}
                roundedTop={lined ? undefined : '16px'}
                aria-label="Detalhes da disciplina"
              >
                {details}
              </Drawer.Content>
            </Drawer.Positioner>
          </Portal>
        </Drawer.Root>
      )}
    </Flex>
  );
}

function Key({ color, dashed, children }: { color: string; dashed?: boolean; children: ReactNode }) {
  return (
    <Flex as="span" align="center" gap="6px">
      <Box as="span" w="20px" borderTopWidth="2px" borderStyle={dashed ? 'dashed' : 'solid'} borderColor={color} />
      {children}
    </Flex>
  );
}

function WeekBar({ planner: { state }, preview }: { planner: Planner; preview: string | null }) {
  const warnings = plan.warningsOf(state);
  const clashes = warnings.filter((w) => w.kind === 'clash').length;
  const blocked = warnings.filter((w) => w.kind === 'prereq').length;
  return (
    <Flex
      data-week-bar
      position="sticky"
      top={{ base: '8px', lg: `${STEPS_H + 8}px` }}
      zIndex="5"
      align="center"
      gap={{ base: '12px', md: '24px' }}
      p={{ base: '6px 10px', md: '12px 18px' }}
      bg="white"
      borderWidth="1px"
      borderColor="#B2F5EA"
      rounded="12px"
      boxShadow="0 4px 12px #0000001A"
    >
      <MiniWeek state={state} preview={preview} days={DAYS} colorOf={(c) => planColor(state.planned, c)} />
      <Box flex="1" minW="0">
        <Text fontSize={{ base: '14px', md: '17px' }} fontWeight="700" color={C.dark}>
          {plural(state.planned.size, 'escolhida', 'escolhidas')} ·{' '}
          {plural(plan.lessonsPerWeek(state.planned), 'aula', 'aulas')}/semana
        </Text>
        <Flex gap="6px" wrap="wrap" mt="3px">
          {clashes > 0 && <Tag tone="red">{plural(clashes, 'choque', 'choques')}</Tag>}
          {blocked > 0 && <Tag tone="amber">{blocked} sem pré-requisito</Tag>}
        </Flex>
      </Box>
    </Flex>
  );
}

const field = {
  h: '36px',
  bg: 'white',
  borderColor: '#CBD5E0',
  rounded: '6px',
  fontSize: { base: '13px', md: '14px' },
  px: { base: '8px', md: '12px' },
} as const;

function Toolbar({
  planner: { state },
  view,
  goal,
  onView,
  onEnter,
}: {
  planner: Planner;
  view: UpcomingView;
  goal: string;
  onView: (v: UpcomingView) => void;
  onEnter: () => void;
}) {
  const active = Number(!!view.turno) + Number(!!goal);
  const [open, setOpen] = useState(active > 0);
  const remaining = curso.courses.filter((c) => !state.approved.has(c.code));
  const shows: [Filter['show'], string, number][] = [
    ['available', 'Liberadas', remaining.filter((c) => plan.statusOf(state, c.code) === 'available').length],
    ['all', 'Todas', remaining.length],
    ['planned', 'Escolhidas', state.planned.size],
  ];
  return (
    <Flex gap={{ base: '6px', md: '10px' }} wrap="wrap" align="center">
      <Flex role="group" aria-label="Mostrar" gap="4px" w={{ base: '100%', md: 'auto' }}>
        {shows.map(([id, label, n]) => (
          <RawButton
            key={id}
            type="button"
            aria-pressed={view.show === id}
            onClick={() => onView({ ...view, show: id })}
            px={{ base: '9px', md: '12px' }}
            h="34px"
            rounded="full"
            whiteSpace="nowrap"
            fontSize={{ base: '13px', md: '14px' }}
            fontWeight="500"
            bg={view.show === id ? '#B2F5EA' : 'transparent'}
            color={view.show === id ? '#234E52' : C.muted}
            _hover={{ color: '#234E52' }}
          >
            {label} · {n}
          </RawButton>
        ))}
      </Flex>
      <Input
        {...field}
        type="search"
        aria-label="Buscar por nome ou código"
        placeholder="Buscar…"
        minW="0"
        flex={{ base: '1 1 0', md: '0 1 260px' }}
        value={view.text}
        onChange={(e) => onView({ ...view, text: e.target.value, show: e.target.value ? 'all' : view.show })}
        onKeyDown={(e) => e.key === 'Enter' && onEnter()}
        _focusVisible={FOCUS}
      />
      <Action look="outline" h="36px" px="12px" aria-expanded={open} onClick={() => setOpen(!open)}>
        <SlidersHorizontal aria-hidden /> Filtros{active > 0 && ` · ${active}`}
      </Action>
      {open && (
        <Flex gap={{ base: '6px', md: '10px' }} w="100%">
          {curso.turnos.length > 1 && (
            <NativeSelect.Root w="auto" minW="0" flex={{ base: '1 1 0', md: '0 0 172px' }}>
              <NativeSelect.Field
                {...field}
                pe={{ base: '22px', md: '32px' }}
                textOverflow="ellipsis"
                aria-label="Turno"
                value={view.turno}
                onChange={(e) => onView({ ...view, turno: e.target.value as Filter['turno'] })}
              >
                <option value="">Turno: todos</option>
                <option value="Matutino">Manhã</option>
                <option value="Vespertino">Tarde</option>
              </NativeSelect.Field>
              <NativeSelect.Indicator insetEnd={{ base: '3px', md: '8px' }} />
            </NativeSelect.Root>
          )}
          <NativeSelect.Root w="auto" minW="0" flex={{ base: '1.25 1 0', md: '1 1 200px' }} maxW={{ md: '300px' }}>
            <NativeSelect.Field
              {...field}
              pe={{ base: '22px', md: '32px' }}
              textOverflow="ellipsis"
              aria-label="Objetivo: disciplina que quero cursar"
              value={goal}
              onChange={(e) => onView({ ...view, goal: e.target.value, show: e.target.value ? 'all' : view.show })}
            >
              <option value="">Quero cursar…</option>
              {remaining.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </NativeSelect.Field>
            <NativeSelect.Indicator insetEnd={{ base: '3px', md: '8px' }} />
          </NativeSelect.Root>
        </Flex>
      )}
    </Flex>
  );
}

function GoalNote({ planner: { state }, goal, onClear }: { planner: Planner; goal: string; onClear: () => void }) {
  const { missing, available } = plan.goalOf(state, goal);
  return (
    <Flex role="status" align="center" gap="10px" px="14px" py="8px" bg="#EBF8FF" color="#2A4365" rounded="8px">
      <Target size={18} aria-hidden style={{ flexShrink: 0 }} />
      <Text flex="1">
        {missing.length === 0 ? (
          <>
            <b>{curso.nameOf(goal)}</b> já está liberada.
          </>
        ) : (
          <>
            Para cursar <b>{curso.nameOf(goal)}</b>, {missing.length === 1 ? 'falta' : 'faltam'}{' '}
            <b>{plural(missing.length, 'disciplina', 'disciplinas')}</b>: {curso.namesOf(missing, 5)}.{' '}
            {available.length === 1 ? 'Já está liberada' : 'Já estão liberadas'}: {curso.namesOf(available)}.
          </>
        )}
      </Text>
      <RawButton type="button" aria-label="Remover objetivo" p="4px" rounded="6px" onClick={onClear}>
        <X size={16} aria-hidden />
      </RawButton>
    </Flex>
  );
}
