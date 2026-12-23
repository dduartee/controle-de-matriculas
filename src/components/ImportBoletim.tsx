import { useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Box, Dialog, Flex, Portal, Text } from '@chakra-ui/react';
import { ExternalLink, FileUp, X } from 'lucide-react';
import type { Boletim } from '../lib/boletim.ts';
import { pdfText } from '../lib/pdfText.ts';
import { boletim, curso } from '../atual.ts';
import { C } from '../theme.ts';
import { plural } from '../lib/text.ts';
import { Action, CheckMark, RawButton } from './ui.tsx';

const SIGAA_LOGIN = 'https://sig.ifsc.edu.br/sigaa/verTelaLogin.do';
/** Janela separada à direita, com o app visível ao lado. Se o navegador bloquear, o link abre em outra aba. */
const openSigaa = (e: MouseEvent) => {
  const width = Math.min(1000, Math.round(screen.availWidth * 0.6));
  const w = window.open(
    SIGAA_LOGIN,
    '_blank',
    `popup,width=${width},height=${screen.availHeight},left=${screen.availWidth - width},top=0`,
  );
  if (!w) return;
  w.opener = null;
  e.preventDefault();
};

/** Botão + janela: lê o boletim no próprio navegador e mostra o resultado antes de aplicar. */
export function ImportBoletim({
  current,
  onApply,
  trigger,
}: {
  current: number;
  onApply: (codes: string[], boletim: Boletim) => void;
  trigger?: (open: () => void) => ReactNode;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<Boletim | null>(null);
  const [error, setError] = useState('');
  const [expected, setExpected] = useState<readonly string[]>([]);

  const show = (text: string) => {
    const r = boletim.parse(text);
    const found = r.approved.length + r.enrolled.length > 0;
    setResult(found ? r : null);
    const letters = text.replace(/\s/g, '').length;
    setError(
      found
        ? ''
        : letters < 50
          ? 'Não consegui ler esse PDF. Ele parece ser uma imagem. Abra o boletim no SIGAA e use Imprimir → Salvar como PDF.'
          : 'Não encontrei disciplinas do curso nesse arquivo. Confira se é o Boletim Individual do SIGAA.',
    );
    setExpected([]);
  };
  const read = async (f: File) => {
    let text = '';
    try {
      text = await pdfText(new Uint8Array(await f.arrayBuffer()));
    } catch {
      // PDF que não sabemos ler: cai na mensagem de "não consegui ler texto"
    }
    show(text);
  };
  const start = () => {
    setResult(null);
    setError('');
    setOpen(true);
  };
  const toggle = (code: string) =>
    setExpected(expected.includes(code) ? expected.filter((c) => c !== code) : [...expected, code]);
  const codes = result ? [...result.approved, ...expected] : [];
  const all = !!result && expected.length === result.enrolled.length;
  // Mais recentes primeiro, como no boletim.
  const byTerm = result
    ? [...result.approved].sort((a, b) => result.entries.get(b)!.term.localeCompare(result.entries.get(a)!.term))
    : [];

  return (
    <>
      {trigger ? (
        trigger(start)
      ) : (
        <Action look="outline" onClick={start}>
          <FileUp aria-hidden /> Importar boletim
        </Action>
      )}
      <Dialog.Root placement="center" scrollBehavior="inside" open={open} onOpenChange={(d) => setOpen(d.open)}>
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner px="12px">
            <Dialog.Content bg="white" rounded="12px" maxW="560px" my="16px">
              <Flex justify="space-between" align="center" p="18px 14px 6px 20px">
                <Dialog.Title fontSize="18px" fontWeight="700" color={C.dark}>
                  Importar boletim do SIGAA
                </Dialog.Title>
                <RawButton type="button" aria-label="Fechar" p="6px" rounded="6px" onClick={() => setOpen(false)}>
                  <X size={20} aria-hidden />
                </RawButton>
              </Flex>
              <Flex direction="column" gap="14px" px="20px" pb="6px" overflowY="auto">
                <Dialog.Description color={C.body}>
                  No SIGAA, abra o Boletim Individual e salve a página como PDF. O arquivo não sai do seu navegador.
                </Dialog.Description>
                <input
                  ref={file}
                  type="file"
                  accept="application/pdf,.pdf"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = ''; // permite escolher o mesmo arquivo de novo
                    if (f) void read(f);
                  }}
                />
                <Flex gap="8px" wrap="wrap">
                  {!result && (
                    <Action look="outline" asChild>
                      <a href={SIGAA_LOGIN} target="_blank" rel="noreferrer" onClick={openSigaa}>
                        <ExternalLink aria-hidden /> Abrir SIGAA
                      </a>
                    </Action>
                  )}
                  <Action look={result ? 'outline' : 'primary'} onClick={() => file.current?.click()}>
                    <FileUp aria-hidden /> {result ? 'Escolher outro PDF' : 'Escolher PDF'}
                  </Action>
                </Flex>

                {error && (
                  <Text role="alert" p="10px 12px" bg={C.redSoft} color="#822727" rounded="8px">
                    {error}
                  </Text>
                )}
                {result && (
                  <Flex direction="column" gap="14px">
                    {result.name && (
                      <Text fontSize="16px" fontWeight="700" color={C.dark}>
                        Olá, {result.name}!
                      </Text>
                    )}
                    {result.enrolled.length > 0 && (
                      <Box role="group" aria-label="Em curso" p="12px" bg="#EBF8FF" rounded="8px">
                        <Flex justify="space-between" align="baseline" gap="8px" mb="8px">
                          <Text fontWeight="700" color="#2A4365">
                            Em quais das matriculadas você espera passar?
                          </Text>
                          <RawButton
                            type="button"
                            flexShrink={0}
                            fontSize="13px"
                            fontWeight="600"
                            color={C.blue}
                            textDecoration="underline"
                            onClick={() => setExpected(all ? [] : result.enrolled)}
                          >
                            {all ? 'Desmarcar todas' : 'Marcar todas'}
                          </RawButton>
                        </Flex>
                        <Box display="grid" gap="6px" gridTemplateColumns={{ base: '1fr', md: '1fr 1fr' }}>
                          {result.enrolled.map((code) => {
                            const on = expected.includes(code);
                            return (
                              <RawButton
                                key={code}
                                type="button"
                                role="checkbox"
                                aria-checked={on}
                                data-enrolled={code}
                                onClick={() => toggle(code)}
                                display="flex"
                                gap="8px"
                                p="8px"
                                bg="white"
                                rounded="8px"
                                borderWidth="1.5px"
                                borderStyle={on ? 'dashed' : 'solid'}
                                borderColor={on ? C.blue : C.border}
                              >
                                <CheckMark on={on} color={C.blue} />
                                <CourseName code={code} term={result.entries.get(code)?.term} />
                              </RawButton>
                            );
                          })}
                        </Box>
                        <Text mt="8px" fontSize="13px" color="#2A4365">
                          As marcadas contam como aprovadas e ficam em azul.
                        </Text>
                      </Box>
                    )}
                    {result.approved.length > 0 && (
                      <Box role="group" aria-label="Aprovadas" p="12px" bg={C.tealSoft} rounded="8px">
                        <Text mb="8px" fontWeight="700" color="#234E52">
                          {plural(result.approved.length, 'aprovada', 'aprovadas')}
                        </Text>
                        <Box
                          as="ul"
                          listStyleType="none"
                          display="grid"
                          gap="8px 12px"
                          gridTemplateColumns={{ base: '1fr', md: '1fr 1fr' }}
                        >
                          {byTerm.map((code) => (
                            <li key={code}>
                              <CourseName code={code} term={result.entries.get(code)?.term} />
                            </li>
                          ))}
                        </Box>
                      </Box>
                    )}
                    {result.unknown.length > 0 && (
                      <Text fontSize="13px" color={C.muted}>
                        Não encontrei no curso, confira: {result.unknown.join(', ')}
                      </Text>
                    )}
                  </Flex>
                )}
              </Flex>
              <Flex
                gap="8px"
                wrap="wrap"
                align="center"
                justify="flex-end"
                p="12px 20px 18px"
                borderTopWidth={result ? '1px' : 0}
                borderColor={C.border}
              >
                {result && current > 0 && (
                  <Text flex="1 1 160px" fontSize="13px" color={C.muted}>
                    Vai substituir {plural(current, 'aprovada marcada', 'aprovadas marcadas')} hoje.
                  </Text>
                )}
                <Action look="ghost" onClick={() => setOpen(false)}>
                  Cancelar
                </Action>
                <Action
                  look="primary"
                  disabled={codes.length === 0}
                  onClick={() => {
                    setOpen(false);
                    onApply(codes, result!);
                  }}
                >
                  {codes.length ? `Usar ${plural(codes.length, 'aprovada', 'aprovadas')}` : 'Usar aprovadas'}
                </Action>
              </Flex>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </>
  );
}

function CourseName({ code, term }: { code: string; term?: string }) {
  return (
    <Box as="span" display="block" minW="0" fontSize="13px" lineHeight="1.3" color={C.dark}>
      {curso.nameOf(code)}
      {term && (
        <Text as="span" display="block" fontSize="12px" color={C.muted}>
          {term}
        </Text>
      )}
    </Box>
  );
}
