"use client";

import { createContext, useActionState, useContext, useEffect, useState, type ReactNode } from "react";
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
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, { result: null });
  const setResult = useContext(SetResult);
  useEffect(() => {
    if (state.at) {
      setResult(state.result);
      onState?.(state);
    }
  }, [state, setResult, onState]);
  useFullNavigation(state.redirectTo);
  return (
    <form action={formAction} className={className}>
      <fieldset disabled={pending || !!state.redirectTo} className="contents">{children}</fieldset>
    </form>
  );
}
