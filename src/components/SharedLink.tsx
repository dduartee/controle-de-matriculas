import { useEffect, useState } from 'react';
import { Dialog, Flex, Portal, Text } from '@chakra-ui/react';
import { Check, Link } from 'lucide-react';
import { forgetLink, linkOf, takeLink } from '../lib/link.ts';
import { META, nameOf } from '../lib/planner.ts';
import type { Planner } from '../state/usePlanner.ts';
import { C } from '../theme.ts';
import { copyText } from './copy.tsx';
import { Action, Tag, plural } from './ui.tsx';

/** No celular abre o menu de compartilhar, que também copia; no computador, copia direto. */
export function LinkButton({ planned }: { planned: ReadonlySet<string> }) {
  const [copied, setCopied] = useState(false);
  const send = async () => {
    const url = linkOf(planned);
    if ('share' in navigator && matchMedia('(pointer: coarse)').matches) {
      try {
        return await navigator.share({ title: `Horários ${META.semesterLabel}`, url });
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return; // a pessoa desistiu
      }
    }
    if (await copyText(url)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else prompt('Copie o link:', url);
  };
  return (
    <Action look="outline" onClick={send} title="Quem abrir recebe uma cópia das suas escolhidas e pode alterar">
      {copied ? <Check aria-hidden /> : <Link aria-hidden />}
      <span aria-live="polite">{copied ? 'Link copiado' : 'Enviar link'}</span>
    </Action>
  );
}

/** Abre as escolhidas que vieram num link; se já houver outras neste navegador, pergunta antes de trocar. */
export function SharedLink({ planner, onOpened }: { planner: Planner; onOpened: () => void }) {
  const [codes, setCodes] = useState(takeLink);
  const { approved, planned } = planner.state;
  const incoming = codes.filter((c) => !approved.has(c));
  const ask = incoming.length > 0 && planned.size > 0 && (incoming.length !== planned.size || incoming.some((c) => !planned.has(c)));

  useEffect(() => {
    // Link colado numa aba em que o app já está aberto: a página não recarrega.
    const again = () => setCodes(takeLink());
    addEventListener('hashchange', again);
    return () => removeEventListener('hashchange', again);
  }, []);

  const close = () => {
    forgetLink();
    setCodes([]);
  };
  const use = () => {
    planner.replacePlanned(codes);
    close();
    onOpened();
  };
  useEffect(() => {
    if (codes.length === 0) return;
    if (incoming.length === 0) close(); // nada a trocar: todas já aprovadas aqui
    else if (!ask) use();
  }, [codes]);

  return (
    <Dialog.Root role="alertdialog" placement="center" open={ask} onOpenChange={(d) => !d.open && close()}>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner px="12px">
          <Dialog.Content bg="white" rounded="12px" p="20px" maxW="520px">
            <Dialog.Title fontSize="18px" fontWeight="700" color={C.dark}>
              Trocar suas escolhidas?
            </Dialog.Title>
            <Dialog.Description mt="8px" color={C.body}>
              O link traz {plural(incoming.length, 'disciplina', 'disciplinas')}. {planned.size === 1 ? 'A que você escolheu aqui será substituída' : `As ${planned.size} que você escolheu aqui serão substituídas`}. Suas aprovadas não mudam.
            </Dialog.Description>
            <Flex as="ul" listStyleType="none" wrap="wrap" gap="6px" mt="10px" aria-label="Disciplinas do link">
              {incoming.map((c) => (
                <Text as="li" key={c}>
                  <Tag tone="gray">{nameOf(c)}</Tag>
                </Text>
              ))}
            </Flex>
            <Flex mt="18px" gap="8px" wrap="wrap" justify="flex-end">
              <Action look="outline" onClick={close}>
                Manter as minhas
              </Action>
              <Action look="primary" onClick={use}>
                Usar as do link
              </Action>
            </Flex>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
