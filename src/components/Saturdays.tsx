import { useState } from 'react';
import { Box, Flex, Link, Text } from '@chakra-ui/react';
import { CalendarDays, ChevronDown } from 'lucide-react';
import { curso } from '../atual.ts';
import { C, FOCUS } from '../theme.ts';
import { plural } from '../lib/text.ts';
import { RawButton, Tag } from './ui.tsx';

/** Uma linha com as datas sempre à vista; a explicação abre. */
export function Saturdays() {
  const dates = curso.campus.saturdaysIn(curso.semesterLabel);
  const [open, setOpen] = useState(false);
  if (dates.length === 0) return null;
  return (
    <Box
      as="section"
      aria-label="Sábados letivos"
      px={{ base: '10px', md: '18px' }}
      bg="white"
      borderWidth="1px"
      borderColor={C.border}
      rounded="12px"
    >
      <Flex gap="6px" align="center" minH="44px">
        <CalendarDays size={18} color={C.teal} aria-hidden style={{ flexShrink: 0 }} />
        <Text fontSize={{ base: '13px', md: '14px' }} fontWeight="700" color={C.dark}>
          {plural(dates.length, 'sábado letivo', 'sábados letivos')}
          <Text as="span" display={{ base: 'none', md: 'inline' }}>
            {' '}
            em {curso.semesterLabel}
          </Text>
        </Text>
        {dates.map((d) => (
          <Tag key={d} tone="teal">
            {d}
          </Tag>
        ))}
        <RawButton
          type="button"
          aria-expanded={open}
          aria-label="Sobre os sábados letivos"
          onClick={() => setOpen(!open)}
          display="flex"
          alignItems="center"
          justifyContent="center"
          ml="auto"
          mr="-6px"
          w="40px"
          h="40px"
          rounded="8px"
          color={C.muted}
        >
          <ChevronDown size={18} aria-hidden style={{ transform: open ? 'rotate(180deg)' : undefined }} />
        </RawButton>
      </Flex>
      <Text display={open ? 'block' : 'none'} pb="12px" pl={{ md: '24px' }} fontSize="13px" color={C.muted}>
        {curso.campus.saturdaysNote}{' '}
        <Link
          href={curso.campus.calendarUrl}
          target="_blank"
          rel="noreferrer"
          color={C.teal}
          textDecoration="underline"
          rounded="4px"
          _focusVisible={FOCUS}
        >
          Ver calendário
        </Link>
      </Text>
    </Box>
  );
}
