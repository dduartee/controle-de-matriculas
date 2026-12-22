import { useEffect, useState } from 'react';
import { Box, Dialog, Flex, Portal, Text } from '@chakra-ui/react';
import { Download, X } from 'lucide-react';
import { VIEWS, colinhaPng, type Shape, type View } from '../lib/colinha.ts';
import { META, type State } from '../lib/planner.ts';
import { C } from '../theme.ts';
import { Action, RawButton } from './ui.tsx';

const SHAPES: { id: Shape; label: string }[] = [
  { id: 'phone', label: 'Celular (em pé)' },
  { id: 'computer', label: 'Computador (deitada)' },
];

/** Botão + janela: escolhe a forma da colinha, mostra a prévia e baixa a imagem. */
export function ColinhaDialog({ state }: { state: State }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>('grid');
  const [shape, setShape] = useState<Shape>('phone');
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    let made = '';
    let live = true;
    setFailed(false);
    colinhaPng(state, view, shape).then(
      (b) => live && setUrl((made = URL.createObjectURL(b))),
      () => live && setFailed(true)
    );
    return () => {
      live = false;
      setUrl('');
      // O navegador pode ainda estar salvando a imagem.
      if (made) setTimeout(() => URL.revokeObjectURL(made), 60_000);
    };
  }, [open, state, view, shape]);

  const option = (on: boolean) => ({ role: 'radio', 'aria-checked': on, rounded: '8px', borderWidth: '1.5px', borderColor: on ? C.teal : C.border, bg: on ? C.tealSoft : 'white', color: C.dark, _hover: { borderColor: C.teal } });
  return (
    <>
      <Action look="primary" onClick={() => setOpen(true)}>
        <Download aria-hidden /> Baixar colinha
      </Action>
      <Dialog.Root placement="center" scrollBehavior="inside" open={open} onOpenChange={(d) => setOpen(d.open)}>
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner px="12px">
            <Dialog.Content bg="white" rounded="12px" maxW="820px" my="12px" maxH="calc(100dvh - 24px)">
              <Flex justify="space-between" align="center" p="14px 14px 8px 20px">
                <Dialog.Title fontSize="18px" fontWeight="700" color={C.dark}>
                  Baixar colinha
                </Dialog.Title>
                <RawButton type="button" aria-label="Fechar" p="6px" rounded="6px" onClick={() => setOpen(false)}>
                  <X size={20} aria-hidden />
                </RawButton>
              </Flex>
              <Flex direction={{ base: 'column', md: 'row' }} gap="16px" px="20px" pb="12px" overflowY="auto">
                <Flex direction="column" gap="12px" w={{ md: '270px' }} flexShrink={0}>
                  <Box role="radiogroup" aria-label="Como mostrar" display="grid" gap="6px" gridTemplateColumns={{ base: '1fr 1fr', md: '1fr' }}>
                    {(Object.keys(VIEWS) as View[]).map((v) => (
                      <RawButton key={v} type="button" p="8px 10px" {...option(v === view)} onClick={() => setView(v)}>
                        <Text as="span" display="block" fontWeight="700" fontSize="13px">
                          {VIEWS[v].label}
                        </Text>
                        <Text as="span" display={{ base: 'none', md: 'block' }} fontSize="12px" color={C.muted}>
                          {VIEWS[v].hint}
                        </Text>
                      </RawButton>
                    ))}
                  </Box>
                  <Flex role="radiogroup" aria-label="Formato" gap="6px">
                    {SHAPES.map((s) => (
                      <RawButton key={s.id} type="button" flex="1" p="8px" fontSize="12px" fontWeight="500" textAlign="center" {...option(s.id === shape)} onClick={() => setShape(s.id)}>
                        {s.label}
                      </RawButton>
                    ))}
                  </Flex>
                </Flex>
                <Flex flex="1" minW="0" justify="center" align="center" bg={C.subtle} rounded="8px" p="10px" minH={{ base: '300px', md: '520px' }}>
                  {url ? (
                    <img src={url} alt={`Prévia da colinha: ${VIEWS[view].label}`} style={{ maxWidth: '100%', maxHeight: '500px', borderRadius: 4, boxShadow: '0 1px 6px #0003' }} />
                  ) : (
                    <Text role="status" color={C.muted}>
                      {failed ? 'Não foi possível gerar a imagem neste navegador.' : 'Gerando a prévia…'}
                    </Text>
                  )}
                </Flex>
              </Flex>
              <Flex justify="flex-end" gap="8px" p="12px 20px 16px" borderTopWidth="1px" borderColor={C.border}>
                <Action look="ghost" onClick={() => setOpen(false)}>
                  Fechar
                </Action>
                <Action look="primary" disabled={!url} onClick={() => Object.assign(document.createElement('a'), { href: url, download: `grade-${META.semesterLabel.replace('/', '-')}-${view}.png` }).click()}>
                  <Download aria-hidden /> Baixar imagem
                </Action>
              </Flex>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </>
  );
}
