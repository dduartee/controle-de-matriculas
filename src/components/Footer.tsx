import { Box, Flex, Link, Text } from '@chakra-ui/react';
import { curso } from '../atual.ts';
import { C, FOCUS } from '../theme.ts';
import { REPO } from './Header.tsx';

const LINKS = [
  ['Ver currículos no SIGAA', curso.sigaaUrl],
  ['Ver horários no site do IFSC', curso.campus.timetableUrl],
  ['Avisar de um erro', `${REPO}/issues`],
];

export function Footer() {
  return (
    <Box
      as="footer"
      mt="auto"
      bg="white"
      borderTopWidth="1px"
      borderColor={C.border}
      fontSize="12px"
      lineHeight="1.6"
      color={C.muted}
    >
      <Flex
        maxW="1264px"
        mx="auto"
        px={{ base: '12px', md: '32px' }}
        py="20px"
        gap="12px 48px"
        direction={{ base: 'column', lg: 'row' }}
        justify="space-between"
      >
        <Box>
          <Text fontWeight="700">Fontes</Text>
          {curso.sources.map((s) => (
            <Text key={s}>{s}.</Text>
          ))}
        </Box>
        <Box>
          <Text>Este site ajuda a planejar. A matrícula é feita no SIGAA.</Text>
          <Text>
            O site conta visitas e mede a velocidade, sem cookies. Seu boletim nunca sai do seu navegador. Suas escolhas
            só saem se você compartilhar.
          </Text>
          <Flex gap="4px 16px" wrap="wrap">
            {LINKS.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                target="_blank"
                rel="noreferrer"
                color={C.teal}
                textDecoration="underline"
                rounded="4px"
                _focusVisible={FOCUS}
              >
                {label}
              </Link>
            ))}
          </Flex>
        </Box>
      </Flex>
    </Box>
  );
}
