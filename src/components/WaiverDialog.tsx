import { useState } from 'react';
import { Dialog, Flex, Portal, Text, Textarea } from '@chakra-ui/react';
import { Mail } from 'lucide-react';
import { nameOf, waiverText, type State } from '../lib/planner.ts';
import { C, FOCUS } from '../theme.ts';
import { CopyButton } from './copy.tsx';
import { Action } from './ui.tsx';

/** Contato publicado na página do curso no site do IFSC. */
const CONTACT = 'superior.chapeco@ifsc.edu.br';

/** Botão + janela com o pedido de quebra pronto para completar; o app não envia nada. */
export function WaiverDialog({ state, code, color }: { state: State; code: string; color: string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const mail = `mailto:${CONTACT}?subject=${encodeURIComponent(`Quebra de pré-requisito: ${nameOf(code)}`)}&body=${encodeURIComponent(text.replace(/\n/g, '\r\n'))}`;
  return (
    <>
      <Action
        look="outline"
        h="30px"
        px="10px"
        fontSize="13px"
        color={color}
        aria-label={`Pedir quebra de pré-requisito de ${nameOf(code)}`}
        onClick={() => {
          setText(waiverText(state, code));
          setOpen(true);
        }}
      >
        Pedir quebra
      </Action>
      <Dialog.Root placement="center" scrollBehavior="inside" open={open} onOpenChange={(d) => setOpen(d.open)}>
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner px="12px">
            <Dialog.Content bg="white" rounded="12px" p="20px" maxW="600px" my="16px">
              <Dialog.Title fontSize="18px" fontWeight="700" color={C.dark}>
                Pedir quebra de pré-requisito
              </Dialog.Title>
              <Dialog.Description mt="6px" color={C.body}>
                Complete seus dados e a justificativa e envie à coordenação do curso. A quebra depende do Colegiado, então peça antes do fim da matrícula.
              </Dialog.Description>
              <Textarea mt="12px" flexShrink={1} h="300px" aria-label="Texto do pedido" fontSize="14px" lineHeight="1.45" borderColor="#CBD5E0" value={text} onChange={(e) => setText(e.target.value)} _focusVisible={FOCUS} />
              <Text mt="8px" fontSize="13px" color={C.muted}>
                O e-mail abre para {CONTACT}, contato do curso no site do IFSC. Confirme se é o canal certo.
              </Text>
              <Flex mt="14px" gap="8px" wrap="wrap" justify="flex-end">
                <Action look="ghost" onClick={() => setOpen(false)}>
                  Fechar
                </Action>
                <CopyButton text={text} label="Copiar texto" done="Copiado" />
                <Action look="primary" asChild>
                  <a href={mail}>
                    <Mail aria-hidden /> Abrir no e-mail
                  </a>
                </Action>
              </Flex>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </>
  );
}
