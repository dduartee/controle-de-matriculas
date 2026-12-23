import { curso, plan } from '../atual.ts';
import { useEffect, useMemo, useState } from 'react';
import type { Boletim } from '../lib/boletim.ts';
import * as P from '../lib/planejador.ts';

const STORAGE_KEY = curso.storageKey;

function load(): P.State {
  try {
    return plan.parseSaved(localStorage.getItem(STORAGE_KEY)) ?? P.emptyState();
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
      toggleApproved: (code: string) => setState((s) => plan.toggleApproved(s, code)),
      approveAll: (codes: readonly string[]) => setState((s) => plan.approveAll(s, codes)),
      importBoletim: (codes: readonly string[], { entries, name }: Boletim) => {
        setState((s) => plan.replaceApproved(s, codes, entries));
        setName(name);
      },
      toggleSemester: (sem: number) => setState((s) => plan.toggleSemester(s, sem)),
      togglePlanned: (code: string) => setState((s) => plan.togglePlanned(s, code)),
      toggleWaiver: (code: string) => setState((s) => plan.toggleWaiver(s, code)),
      replacePlanned: (codes: readonly string[]) => setState((s) => plan.replacePlanned(s, codes)),
      requestClear: () => setState(plan.requestClear),
      resolvePending: (scope: P.ConfirmScope) => setState((s) => plan.resolvePending(s, scope)),
    }),
    [],
  );

  // Limpar tudo apaga o boletim, e a saudação sai junto.
  return { state, name: state.boletim.size ? importedName : '', ...actions };
}

export type Planner = ReturnType<typeof usePlanner>;
