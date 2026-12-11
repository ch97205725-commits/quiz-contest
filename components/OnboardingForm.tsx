"use client";

import { useActionState } from "react";
import { createProfile, type ActionState } from "@/lib/actions/auth";
import { useFullNavigation } from "@/components/useFullNavigation";

export function OnboardingForm({ suggestedName }: { suggestedName: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createProfile, { result: null });
  useFullNavigation(state.redirectTo);
  return (
    <form action={action} className="mt-6 max-w-sm space-y-4">
      <label className="block">
        <span className="text-sm">표시 이름(1~30자, 순위표에 보임)</span>
        <input name="displayName" defaultValue={suggestedName} maxLength={30} required
          className="mt-1 w-full rounded border border-zinc-300 px-2 py-1" />
      </label>
      <fieldset className="space-y-1">
        <legend className="text-sm">역할</legend>
        <label className="flex items-center gap-2"><input type="radio" name="role" value="setter" required /> 출제자</label>
        <label className="flex items-center gap-2"><input type="radio" name="role" value="player" /> 응시자</label>
      </fieldset>
      <p className="text-sm text-red-700">역할은 한 번 정하면 바꿀 수 없습니다.</p>
      <button type="submit" disabled={pending || !!state.redirectTo} className="rounded bg-zinc-900 px-3 py-1.5 text-white disabled:opacity-50">
        정하기
      </button>
      <p data-testid="result" aria-live="polite" className="min-h-6 text-sm">{state.result}</p>
    </form>
  );
}
