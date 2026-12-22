import { useState } from 'react';
import { ClipboardCheck, ClipboardCopy } from 'lucide-react';
import { Action } from './ui.tsx';

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Navegador sem a API de área de transferência. Fica ao lado do foco para funcionar dentro de janelas.
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    (document.activeElement?.parentElement ?? document.body).append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

export function CopyButton({ text, label, done, small }: { text: string; label: string; done: string; small?: boolean }) {
  // Guarda o texto copiado: se ele mudar, o botão volta ao normal sozinho.
  const [copied, setCopied] = useState<{ text: string; ok: boolean } | null>(null);
  const last = copied?.text === text ? copied : null;
  return (
    <Action look="outline" {...(small && { h: '32px', px: '10px', fontSize: '13px' })} onClick={async () => setCopied({ text, ok: await copyText(text) })}>
      {last?.ok ? <ClipboardCheck aria-hidden /> : <ClipboardCopy aria-hidden />}
      <span aria-live="polite">{last ? (last.ok ? done : 'Não foi possível copiar') : label}</span>
    </Action>
  );
}
