import type { ReactNode } from 'react';
import { Box, Flex, Heading, Text } from '@chakra-ui/react';
import { ArrowRight, CircleCheck, CircleDashed, Minus, Plus, Target, TriangleAlert } from 'lucide-react';
import { curso, plan } from '../atual.ts';
import { DAYS } from '../campi/types.ts';
import type { Planner } from '../state/usePlanner.ts';
import { C, planColor } from '../theme.ts';
import { courseStatus } from './courseStatus.ts';
import { Action, MiniWeek, RawButton, Tag } from './ui.tsx';

const LOWER = new Set(['de', 'da', 'do', 'dos', 'das', 'e']);
/** Os dados trazem os docentes em caixa alta. */
const personName = (raw: string) =>
  raw
    .toLowerCase()
    .split(/\s+/)
    .map((w) => (LOWER.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');

interface Props {
  planner: Planner;
  code: string;
  goal: string;
  showWeek: boolean;
  closeButton: ReactNode;
  onSelect: (code: string) => void;
  onGoal: (code: string) => void;
  onSchedule: () => void;
}

export function CourseDetails({ planner, code, goal, showWeek, closeButton, onSelect, onGoal, onSchedule }: Props) {
  const { state } = planner;
  const c = curso.byCode.get(code)!;
  const chosen = state.planned.has(code);
  const status = courseStatus(state, code);
  const clashes = plan.clashesOf(state, code);
  const direct = curso.dependentsOf(code);
  const later = [...curso.descendantsOf(code)].filter((d) => !direct.includes(d));
  const teachers = [...new Set(c.schedule.map((e) => personName(e.teacher)))];

  return (
    <Flex direction="column" h="100%" minH="0" data-details={code}>
      <Flex
        justify="space-between"
        align="flex-start"
        gap="8px"
        p="18px 14px 14px 20px"
        borderBottomWidth="1px"
        borderColor={C.border}
      >
        <Box>
          <Text fontSize="12px" color={C.muted}>
            {c.semester}º semestre · código {code}
          </Text>
          <Heading as="h2" fontSize="20px" lineHeight="1.25" fontWeight="700" color={C.dark} mb="6px">
            {c.name}
          </Heading>
          <Tag tone={status.tone}>{status.label}</Tag>
        </Box>
        {closeButton}
      </Flex>

      <Flex direction="column" gap="18px" flex="1" minH="0" overflowY="auto" p="16px 20px">
        {clashes.length > 0 && (
          <Flex gap="10px" p="10px 12px" bg={C.redSoft} color="#822727" rounded="8px" borderLeft={`4px solid ${C.red}`}>
            <TriangleAlert size={18} aria-hidden style={{ flexShrink: 0 }} />
            <Box>
              {clashes.map((x) => (
                <Text key={x.a + x.b + x.day + x.start}>
                  <b>Choca com {curso.nameOf(x.a === code ? x.b : x.a)}</b>, {x.day} {x.start}–{x.end}
                </Text>
              ))}
            </Box>
          </Flex>
        )}

        <Section title={`Horário ${curso.semesterLabel}`}>
          {c.optional && <Text>Optativa.</Text>}
          {!c.hasSchedule && <Text>Sem horário neste período letivo.</Text>}
          {c.schedule.map((e, i) => (
            <Text key={i} color={C.dark}>
              {e.day} {e.start}–{e.end}
              <Text as="span" color={C.muted}>
                {' '}
                · {e.room}
                {e.note && ` · ${e.note.label}`}
              </Text>
            </Text>
          ))}
          {teachers.length > 0 && (
            <Text fontSize="13px" color={C.muted}>
              {teachers.join(' · ')}
            </Text>
          )}
          {showWeek && c.hasSchedule && (
            <Box mt="6px">
              <MiniWeek state={state} preview={code} days={DAYS} colorOf={(x) => planColor(state.planned, x)} />
            </Box>
          )}
        </Section>

        <Section title="Precisa de" color={C.blue}>
          <CourseList planner={planner} codes={c.prerequisites} empty="Nenhum pré-requisito." onSelect={onSelect} />
          {c.minSemester && <Text fontSize="13px">Exige estar a partir do {c.minSemester}º semestre.</Text>}
        </Section>

        {c.corequisites.length > 0 && (
          <Section title="Cursar antes ou junto" color={C.muted}>
            <CourseList planner={planner} codes={c.corequisites} empty="" onSelect={onSelect} />
          </Section>
        )}

        <Section title="Dependentes" color={C.teal}>
          <CourseList planner={planner} codes={direct} empty="Nenhuma disciplina depende desta." onSelect={onSelect} />
          {later.length > 0 && (
            <Text fontSize="13px" color={C.muted}>
              E, mais adiante, {curso.namesOf(later, 5)}.
            </Text>
          )}
        </Section>
      </Flex>

      <Flex gap="8px" wrap="wrap" p="12px 20px" borderTopWidth="1px" borderColor={C.border}>
        <Action look={chosen ? 'danger' : 'primary'} flex="1" onClick={() => planner.togglePlanned(code)}>
          {chosen ? <Minus aria-hidden /> : <Plus aria-hidden />}
          {chosen ? 'Tirar dos horários' : 'Escolher'}
        </Action>
        {chosen && (
          <Action look="primary" flex="1" onClick={onSchedule}>
            Ver horários <ArrowRight aria-hidden />
          </Action>
        )}
        <Action look="ghost" w="100%" aria-pressed={goal === code} onClick={() => onGoal(goal === code ? '' : code)}>
          <Target aria-hidden /> {goal === code ? 'Remover objetivo' : 'Definir como objetivo'}
        </Action>
      </Flex>
    </Flex>
  );
}

function Section({ title, color, children }: { title: string; color?: string; children: ReactNode }) {
  return (
    <Flex as="section" direction="column" gap="6px">
      <Flex as="h3" align="center" gap="8px" fontSize="13px" fontWeight="700" color={C.muted}>
        {color && <Box as="span" w="12px" h="3px" bg={color} rounded="2px" />}
        {title}
      </Flex>
      {children}
    </Flex>
  );
}

function CourseList({
  planner: { state },
  codes,
  empty,
  onSelect,
}: {
  planner: Planner;
  codes: readonly string[];
  empty: string;
  onSelect: (code: string) => void;
}) {
  if (!codes.length)
    return (
      <Text fontSize="13px" color={C.muted}>
        {empty}
      </Text>
    );
  return codes.map((code) => {
    const ok = state.approved.has(code);
    return (
      <RawButton
        key={code}
        type="button"
        disabled={ok}
        onClick={() => onSelect(code)}
        display="flex"
        alignItems="center"
        gap="8px"
        p="7px 10px"
        bg={C.page}
        rounded="8px"
        _hover={{ bg: C.subtle }}
        _disabled={{ cursor: 'default', bg: C.page }}
      >
        <Box as="span" color={ok ? C.green : C.muted} flexShrink={0}>
          {ok ? <CircleCheck size={16} aria-label="aprovada" /> : <CircleDashed size={16} aria-label="restante" />}
        </Box>
        <span>{curso.nameOf(code)}</span>
      </RawButton>
    );
  });
}
