import { Dialog, Flex, Portal, Text } from '@chakra-ui/react';
import { nameOf, type Pending } from '../lib/planner.ts';
import type { Planner } from '../state/usePlanner.ts';
import { C } from '../theme.ts';
import { Action, Tag, plural } from './ui.tsx';

function copy(p: Pending) {
  if (p.kind === 'clear')
    return { title: 'Limpar tudo?', text: 'As aprovadas e as escolhidas serão apagadas deste navegador.', only: 'Limpar tudo', deps: [] };
  const [title, only] =
    p.kind === 'course' ? [`Desmarcar ${nameOf(p.code)}?`, 'Só esta'] : [`Desmarcar o ${p.sem}º semestre?`, 'Só este semestre'];
  return {
    title,
    only,
    deps: p.deps,
    text: `${plural(p.deps.length, 'dependente aprovada', 'dependentes aprovadas')}. Se continuarem marcadas, vão aparecer com aviso de pré-requisito faltando.`,
  };
}

export function ConfirmDialog({ planner }: { planner: Planner }) {
  const p = planner.state.pending;
  const c = p && copy(p);
  return (
    <Dialog.Root role="alertdialog" placement="center" open={!!p} onOpenChange={(d) => !d.open && planner.resolvePending('cancel')}>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner px="12px">
          {c && (
            <Dialog.Content bg="white" rounded="12px" p="20px" maxW="520px">
              <Dialog.Title fontSize="18px" fontWeight="700" color={C.dark}>
                {c.title}
              </Dialog.Title>
              <Dialog.Description mt="8px" color={C.body}>
                {c.text}
              </Dialog.Description>
              {c.deps.length > 0 && (
                <Flex as="ul" listStyleType="none" wrap="wrap" gap="6px" mt="10px" aria-label="Dependentes aprovadas">
                  {c.deps.map((d) => (
                    <Text as="li" key={d}>
                      <Tag tone="gray">{nameOf(d)}</Tag>
                    </Text>
                  ))}
                </Flex>
              )}
              <Flex mt="18px" gap="8px" wrap="wrap" justify="flex-end">
                <Action look="ghost" onClick={() => planner.resolvePending('cancel')}>
                  Cancelar
                </Action>
                <Action look="danger" onClick={() => planner.resolvePending('only')}>
                  {c.only}
                </Action>
                {c.deps.length > 0 && (
                  <Action look="danger" bg={C.red} color="white" _hover={{ bg: '#9B2C2C' }} onClick={() => planner.resolvePending('deps')}>
                    Com dependentes ({c.deps.length})
                  </Action>
                )}
              </Flex>
            </Dialog.Content>
          )}
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
