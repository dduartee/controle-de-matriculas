import { useState } from 'react';
import { Box, Flex, Heading, Text } from '@chakra-ui/react';
import { ArrowLeft, Check, ChevronDown, Info, Link2Off, Trash2, TriangleAlert } from 'lucide-react';
import { curso, plan } from '../atual.ts';
import type { Warning } from '../lib/planejador.ts';
import type { Planner } from '../state/usePlanner.ts';
import { C, planColor } from '../theme.ts';
import { ColinhaDialog } from './ColinhaDialog.tsx';
import { CopyButton } from './copy.tsx';
import { LinkButton } from './SharedLink.tsx';
import { Saturdays } from './Saturdays.tsx';
import { PathCard } from './PathCard.tsx';
import { plural } from '../lib/text.ts';
import { courseStatus } from './courseStatus.ts';
import { Action, Card, Page, RawButton, StepHeading, Tag } from './ui.tsx';
import { WeekGrid } from './WeekGrid.tsx';

export function ScheduleStep({ planner, onBack }: { planner: Planner; onBack: () => void }) {
  const { planned } = planner.state;
  const warnings = plan.warningsOf(planner.state);
  const back = (
    <Action
      look="outline"
      display={{ base: planned.size ? 'none' : 'inline-flex', lg: 'inline-flex' }}
      onClick={onBack}
    >
      <ArrowLeft aria-hidden /> Escolher disciplinas
    </Action>
  );
  return (
    <Page>
      <Flex justify="space-between" align="flex-end" gap="12px" wrap="wrap">
        <StepHeading
          title={planner.name && planned.size ? `${planner.name}, seus horários ficaram assim!` : 'Seus horários'}
        >
          {plural(planned.size, 'disciplina', 'disciplinas')} · {plural(plan.lessonsPerWeek(planned), 'aula', 'aulas')}
          /semana
        </StepHeading>
        <Flex gap="8px" wrap="wrap">
          {back}
          {planned.size > 0 && <LinkButton planned={planned} />}
          {planned.size > 0 && <ColinhaDialog state={planner.state} />}
        </Flex>
      </Flex>
      {warnings.length > 0 && (
        <Flex direction="column" gap="8px" role="group" aria-label="Avisos">
          <WarningList warnings={warnings.filter((w) => w.kind === 'clash')} planner={planner} />
          <OtherWarnings warnings={warnings.filter((w) => w.kind !== 'clash')} planner={planner} />
        </Flex>
      )}
      {planned.size === 0 ? (
        <Card>
          <Text>Você ainda não escolheu disciplinas. Volte a Próximas para montar seus horários.</Text>
        </Card>
      ) : (
        <>
          <Saturdays />
          <Flex gap="16px" align="flex-start" direction={{ base: 'column', lg: 'row' }}>
            <WeekGrid state={planner.state} />
            <Chosen planner={planner} />
          </Flex>
          <PathCard state={planner.state} />
        </>
      )}
    </Page>
  );
}

const LOOK = {
  clash: { title: 'Choque de horário', bg: C.redSoft, color: '#822727', accent: C.red, Icon: TriangleAlert },
  prereq: { title: 'Pré-requisito faltando', bg: C.amberSoft, color: '#7B341E', accent: C.amber, Icon: Link2Off },
  waiver: { title: 'Vai pedir quebra', bg: '#EBF8FF', color: '#2A4365', accent: '#2B6CB0', Icon: Link2Off },
  info: { title: 'Para conferir', bg: '#EBF8FF', color: '#2A4365', accent: '#3182CE', Icon: Info },
};

function WarningList({ warnings, planner }: { warnings: Warning[]; planner: Planner }) {
  if (!warnings.length) return null;
  return (
    <Flex as="ul" listStyleType="none" direction="column" gap="8px">
      {warnings.map((w) => (
        <WarningRow
          key={w.waive ?? w.text}
          warning={w}
          onRemove={planner.togglePlanned}
          onWaive={planner.toggleWaiver}
        />
      ))}
    </Flex>
  );
}

/** Choque fica sempre à vista; os outros avisos, quando são vários, viram um resumo que abre. */
function OtherWarnings({ warnings, planner }: { warnings: Warning[]; planner: Planner }) {
  const [open, setOpen] = useState(false);
  if (warnings.length < 2) return <WarningList warnings={warnings} planner={planner} />;
  const count = (kind: Warning['kind']) => warnings.filter((w) => w.kind === kind).length;
  const { bg, color, accent, Icon } = LOOK[warnings[0].kind];
  const summary = [
    count('prereq') && `${count('prereq')} sem pré-requisito`,
    count('waiver') && `${count('waiver')} com quebra a pedir`,
    count('info') && `${count('info')} para conferir`,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <>
      <RawButton
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        display="flex"
        alignItems="center"
        gap="10px"
        w="100%"
        minH="44px"
        px="14px"
        bg={bg}
        color={color}
        rounded="8px"
        borderLeft={`4px solid ${accent}`}
        fontWeight="700"
      >
        <Icon size={18} color={accent} aria-hidden />
        <Text as="span" flex="1">
          {summary}
        </Text>
        <Text as="span" fontWeight="500" fontSize="13px">
          {open ? 'Fechar' : 'Ver'}
        </Text>
        <ChevronDown size={18} aria-hidden style={{ transform: open ? 'rotate(180deg)' : undefined }} />
      </RawButton>
      {open && <WarningList warnings={warnings} planner={planner} />}
    </>
  );
}

function WarningRow({
  warning,
  onRemove,
  onWaive,
}: {
  warning: Warning;
  onRemove: (code: string) => void;
  onWaive: (code: string) => void;
}) {
  const { title, bg, color, accent, Icon } = LOOK[warning.kind];
  return (
    <Flex
      as="li"
      gap="10px"
      wrap="wrap"
      align="center"
      p="10px 14px"
      bg={bg}
      color={color}
      rounded="8px"
      borderLeft={`4px solid ${accent}`}
    >
      <Icon size={18} color={accent} aria-hidden />
      <Text flex="1 1 200px">
        <b>{title}.</b> {warning.text}
      </Text>
      {warning.waive && (
        <Action
          look="outline"
          h="30px"
          px="10px"
          fontSize="13px"
          color={accent}
          aria-pressed={warning.kind === 'waiver'}
          aria-label={`Vou pedir quebra de pré-requisito para ${curso.nameOf(warning.waive)}`}
          onClick={() => onWaive(warning.waive!)}
        >
          {warning.kind === 'waiver' && <Check aria-hidden />} Vou pedir quebra
        </Action>
      )}
      {warning.remove.map((code) => (
        <Action
          key={code}
          look="outline"
          h="30px"
          px="10px"
          fontSize="13px"
          color={accent}
          onClick={() => onRemove(code)}
        >
          Tirar {curso.nameOf(code)}
        </Action>
      ))}
    </Flex>
  );
}

function Chosen({ planner }: { planner: Planner }) {
  const { state } = planner;
  return (
    <Card as="section" aria-label="Escolhidas" w={{ base: '100%', lg: '360px' }} flexShrink={0}>
      <Flex justify="space-between" align="center" mb="12px">
        <Heading as="h2" fontSize="17px" fontWeight="700" color={C.dark}>
          Escolhidas
        </Heading>
        <CopyButton small text={plan.planText(state)} label="Copiar lista" done="Copiada" />
      </Flex>
      <Flex as="ul" listStyleType="none" direction="column" gap="8px">
        {[...state.planned].map((code) => {
          const c = curso.byCode.get(code)!;
          const status = courseStatus(state, code);
          return (
            <Flex
              as="li"
              key={code}
              data-chosen={code}
              gap="10px"
              align="center"
              p="9px 10px"
              borderWidth="1px"
              borderColor={C.border}
              rounded="8px"
              borderLeft={`4px solid ${planColor(state.planned, code)}`}
            >
              <Box flex="1" minW="0">
                <Text color={C.dark}>
                  <b>{c.name}</b>
                </Text>
                <Text fontSize="12px" color={C.muted}>
                  {plan.scheduleText(c)}
                </Text>
                {status.tone !== 'purple' && <Tag tone={status.tone}>{status.label.replace('escolhida · ', '')}</Tag>}
              </Box>
              <RawButton
                type="button"
                aria-label={`Tirar ${c.name} dos horários`}
                onClick={() => planner.togglePlanned(code)}
                p="9px"
                rounded="6px"
                bg={C.subtle}
                color={C.muted}
                _hover={{ color: C.red }}
              >
                <Trash2 size={16} aria-hidden />
              </RawButton>
            </Flex>
          );
        })}
      </Flex>
    </Card>
  );
}
