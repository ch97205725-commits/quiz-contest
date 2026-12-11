"use client";

import { createContext, useActionState, useCallback, useContext, useState, type ReactNode } from "react";
import type { ActionState } from "@/lib/action-utils";
import { useFullNavigation } from "@/components/useFullNavigation";

// 화면마다 result는 1개만 둔다(공고 2.6.6항, DESIGN 4.3절). 여러 폼이 이 하나에 결과를 쓴다.
const SetResult = createContext<(r: string | null) => void>(() => {});
const ResultValue = createContext<string | null>(null);

export function ResultProvider({ children, initial = null }: { children: ReactNode; initial?: string | null }) {
  const [result, setResult] = useState<string | null>(initial);
  return (
    <SetResult.Provider value={setResult}>
      <ResultValue.Provider value={result}>{children}</ResultValue.Provider>
    </SetResult.Provider>
  );
}

export function ResultBox({ className = "" }: { className?: string }) {
  const result = useContext(ResultValue);
  return (
    <p data-testid="result" aria-live="polite" className={`min-h-6 rounded bg-zinc-100 px-3 py-2 text-sm ${className}`}>
      {result}
    </p>
  );
}

type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;

export function ActionForm({ action, children, className, onState }: {
  action: Action; children: ReactNode; className?: string; onState?: (s: ActionState) => void;
}) {
  const setResult = useContext(SetResult);
  // 결과는 액션이 끝난 자리에서 바로 쓴다. 승인처럼 이 폼이 든 카드가 다시 그려지며 사라져도 결과가 남게 하려는 것이다.
  const run = useCallback(async (prev: ActionState, fd: FormData) => {
    const s = await action(prev, fd);
    if (s.at) {
      setResult(s.result);
      onState?.(s);
    }
    return s;
  }, [action, setResult, onState]);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(run, { result: null });
  useFullNavigation(state.redirectTo);
  return (
    <form action={formAction} className={className}>
      <fieldset disabled={pending || !!state.redirectTo} className="contents">{children}</fieldset>
    </form>
  );
}
