import { useEffect, useState } from 'react';
import { Flex, Text } from '@chakra-ui/react';
import { PLANNER } from '../data/index.ts';
import { fetchLatest } from '../data/latest.ts';
import { C } from '../theme.ts';
import { RawButton } from './ui.tsx';

/** Avisa que há dados mais novos. Não troca sozinho: a grade mudaria no meio do uso. */
export function NewData() {
  const [found, setFound] = useState(false);
  useEffect(() => {
    void fetchLatest(PLANNER).then(setFound);
  }, []);
  if (!found) return null;
  return (
    <Flex role="status" justify="center" align="center" gap="4px 12px" wrap="wrap" px="16px" py="8px" bg={C.tealSoft} color="#234E52" fontSize="14px">
      <Text>Há horários ou pré-requisitos mais novos. Suas escolhas continuam salvas.</Text>
      <RawButton type="button" minH="32px" px="10px" rounded="6px" fontWeight="700" textDecoration="underline" onClick={() => location.reload()}>
        Atualizar
      </RawButton>
    </Flex>
  );
}
