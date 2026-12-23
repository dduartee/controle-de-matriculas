import { useState } from 'react';
import { ClipboardCheck, ClipboardCopy } from 'lucide-react';
import { copyText } from '../lib/copy.ts';
import { Action } from './ui.tsx';

export function CopyButton({
  text,
  label,
  done,
  small,
}: {
  text: string;
  label: string;
  done: string;
  small?: boolean;
}) {
  // Guarda o texto copiado: se ele mudar, o botão volta ao normal sozinho.
  const [copied, setCopied] = useState<{ text: string; ok: boolean } | null>(null);
  const last = copied?.text === text ? copied : null;
  return (
    <Action
      look="outline"
      {...(small && { h: '32px', px: '10px', fontSize: '13px' })}
      onClick={async () => setCopied({ text, ok: await copyText(text) })}
    >
      {last?.ok ? <ClipboardCheck aria-hidden /> : <ClipboardCopy aria-hidden />}
      <span aria-live="polite">{last ? (last.ok ? done : 'Não foi possível copiar') : label}</span>
    </Action>
  );
}
