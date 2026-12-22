import { useState } from 'react';
import { Download } from 'lucide-react';
import { colinhaPng, type ColinhaSize } from '../lib/colinha.ts';
import { META, type State } from '../lib/planner.ts';
import { Action } from './ui.tsx';

export function ColinhaButton({ state, size, label }: { state: State; size: ColinhaSize; label: string }) {
  const [status, setStatus] = useState<'busy' | 'failed' | null>(null);
  const save = async () => {
    setStatus('busy');
    try {
      const href = URL.createObjectURL(await colinhaPng(state, size));
      const file = `grade-${META.semesterLabel.replace('/', '-')}-${size === 'narrow' ? 'celular' : 'computador'}.png`;
      const a = Object.assign(document.createElement('a'), { href, download: file });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 60_000);
      setStatus(null);
    } catch {
      setStatus('failed');
    }
  };
  return (
    <Action display={{ base: size === 'wide' ? 'none' : 'inline-flex', md: 'inline-flex' }} look={size === 'narrow' ? 'primary' : 'outline'} disabled={status === 'busy'} onClick={save}>
      <Download aria-hidden />
      <span aria-live="polite">{status === 'failed' ? 'Não foi possível gerar a imagem' : label}</span>
    </Action>
  );
}
