import { useEffect, useMemo, useState } from 'react';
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
      replaceApproved: (codes: readonly string[], boletim: P.State['boletim']) => setState((s) => P.replaceApproved(s, codes, boletim)),
      toggleSemester: (sem: number) => setState((s) => P.toggleSemester(s, sem)),
      togglePlanned: (code: string) => setState((s) => P.togglePlanned(s, code)),
      toggleWaiver: (code: string) => setState((s) => P.toggleWaiver(s, code)),
      replacePlanned: (codes: readonly string[]) => setState((s) => P.replacePlanned(s, codes)),
      requestClear: () => setState(P.requestClear),
      resolvePending: (scope: P.ConfirmScope) => setState((s) => P.resolvePending(s, scope)),
    }),
    []
  );

  return { state, ...actions };
}

export type Planner = ReturnType<typeof usePlanner>;
