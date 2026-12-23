import { useEffect, useState } from 'react';
import { Box, Dialog, Flex, Portal, Text } from '@chakra-ui/react';
import { Download, Share2, X } from 'lucide-react';
import { VIEWS, VIEW_IDS, colinhaPng, type View } from '../lib/colinha.ts';
import { linkOf } from '../lib/link.ts';
import { curso, plan } from '../atual.ts';
import { fold, type State } from '../lib/planejador.ts';
import { C } from '../theme.ts';
import { plural } from '../lib/text.ts';
import { Action, RawButton } from './ui.tsx';

/** Ex.: colinha-12-aulas-3-dias-lista.png */
function fileName(planned: State['planned'], view: View): string {
  const days = new Set(plan.analyze(planned).blocks.map((b) => b.entry.day)).size;
  return `${fold(`colinha ${plural(plan.lessonsPerWeek(planned), 'aula', 'aulas')} ${plural(days, 'dia', 'dias')} ${VIEWS[view].label}`).replaceAll(' ', '-')}.png`;
}

/** Botão + janela: escolhe a forma da colinha, mostra a prévia e baixa ou compartilha a imagem. */
export function ColinhaDialog({ state }: { state: State }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>('grid');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [shareFailed, setShareFailed] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    let made = '';
    let live = true;
    colinhaPng(state, view).then(
      (b) => {
        if (!live) return;
        setUrl((made = URL.createObjectURL(b)));
        setFile(new File([b], fileName(state.planned, view), { type: 'image/png' }));
      },
      () => live && setFailed(true),
    );
    return () => {
      live = false;
      setUrl('');
      setFile(null);
      setFailed(false);
      setShareFailed(false);
      // O navegador pode ainda estar salvando a imagem.
      if (made) setTimeout(() => URL.revokeObjectURL(made), 60_000);
    };
  }, [open, state, view]);

  // Nem todo navegador compartilha arquivos, e só em endereço seguro (https ou localhost); sem isso, fica só o de baixar.
  // O link vai no texto, que vira a legenda da imagem; alguns apps ignoram o campo url quando há arquivo.
  const message = file && {
    files: [file],
    text: `Meus horários ${curso.semesterLabel}. Abra para ver ou alterar uma cópia: ${linkOf(state.planned)}`,
  };
  const canShare = !!message && !!navigator.canShare?.(message);
  const share = () =>
    navigator.share(message!).catch((e: unknown) => {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setShareFailed(true); // AbortError: a pessoa desistiu
    });

  const option = (on: boolean) => ({
    role: 'radio',
    'aria-checked': on,
    rounded: '8px',
    borderWidth: '1.5px',
    borderColor: on ? C.teal : C.border,
    bg: on ? C.tealSoft : 'white',
    color: C.dark,
    _hover: { borderColor: C.teal },
  });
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
                  <Box
                    role="radiogroup"
                    aria-label="Como mostrar"
                    display="grid"
                    gap="6px"
                    gridTemplateColumns={{ base: 'repeat(2, 1fr)', md: '1fr' }}
                  >
                    {VIEW_IDS.map((v) => (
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
                </Flex>
                <Flex
                  flex="1"
                  minW="0"
                  justify="center"
                  align="center"
                  bg={C.subtle}
                  rounded="8px"
                  p="10px"
                  minH={{ base: '300px', md: '520px' }}
                >
                  {url ? (
                    <img
                      src={url}
                      alt={`Prévia da colinha: ${VIEWS[view].label}`}
                      style={{ maxWidth: '100%', maxHeight: '500px', borderRadius: 4, boxShadow: '0 1px 6px #0003' }}
                    />
                  ) : (
                    <Text role="status" color={C.muted}>
                      {failed ? 'Não foi possível gerar a imagem neste navegador.' : 'Gerando a prévia…'}
                    </Text>
                  )}
                </Flex>
              </Flex>
              <Flex
                justify="flex-end"
                align="center"
                wrap="wrap"
                gap="8px"
                p="12px 20px 16px"
                borderTopWidth="1px"
                borderColor={C.border}
              >
                {shareFailed && (
                  <Text role="alert" flex="1 1 100%" fontSize="13px" color={C.red}>
                    Não foi possível compartilhar. Baixe a imagem e envie pelo app que preferir.
                  </Text>
                )}
                <Action
                  look="ghost"
                  display={{ base: canShare ? 'none' : 'inline-flex', md: 'inline-flex' }}
                  onClick={() => setOpen(false)}
                >
                  Fechar
                </Action>
                {canShare && (
                  <Action look="outline" onClick={share}>
                    <Share2 aria-hidden /> Enviar com link
                  </Action>
                )}
                <Action
                  look="primary"
                  disabled={!file}
                  onClick={() =>
                    Object.assign(document.createElement('a'), { href: url, download: file!.name }).click()
                  }
                >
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
