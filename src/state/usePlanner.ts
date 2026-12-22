import { useEffect, useMemo, useState } from 'react';
import type { Boletim } from '../lib/boletim.ts';
import * as P from '../lib/planner.ts';

const STORAGE_KEY = 'planejador-eca:state';

function load(): P.State {
  try {
    return P.parseSaved(localStorage.getItem(STORAGE_KEY)) ?? P.emptyState();
  } catch {
    return P.emptyState(); // localStorage bloqueado
  }
}

export function usePlanner() {
  const [state, setState] = useState(load);
  // Fora de `state` de propósito: o nome vive só na memória da página e nunca é salvo.
  const [importedName, setName] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, P.serialize(state));
    } catch {
      // sem persistência: segue só em memória
    }
  }, [state]);

  const actions = useMemo(
    () => ({
      toggleApproved: (code: string) => setState((s) => P.toggleApproved(s, code)),
      approveAll: (codes: readonly string[]) => setState((s) => P.approveAll(s, codes)),
      importBoletim: (codes: readonly string[], { entries, name }: Boletim) => {
        setState((s) => P.replaceApproved(s, codes, entries));
        setName(name);
      },
      toggleSemester: (sem: number) => setState((s) => P.toggleSemester(s, sem)),
      togglePlanned: (code: string) => setState((s) => P.togglePlanned(s, code)),
      toggleWaiver: (code: string) => setState((s) => P.toggleWaiver(s, code)),
      replacePlanned: (codes: readonly string[]) => setState((s) => P.replacePlanned(s, codes)),
      requestClear: () => setState(P.requestClear),
      resolvePending: (scope: P.ConfirmScope) => setState((s) => P.resolvePending(s, scope)),
    }),
    []
  );

  // Limpar tudo apaga o boletim, e a saudação sai junto.
  return { state, name: state.boletim.size ? importedName : '', ...actions };
}

export type Planner = ReturnType<typeof usePlanner>;
