"use client";

import { useActionState } from "react";
import { loginWithGithub, loginWithPassword, type ActionState } from "@/lib/actions/auth";
import { useFullNavigation } from "@/components/useFullNavigation";

// 로그인 칸(공고 2.6.2항). 이 컴포넌트를 쓰는 화면의 result는 이것 하나뿐이다.
export function LoginForm({ initialResult = null }: { initialResult?: string | null }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(loginWithPassword, { result: initialResult });
  const [gh, ghAction, ghPending] = useActionState<ActionState, FormData>(() => loginWithGithub(), { result: null });
  useFullNavigation(state.redirectTo);
  return (
    <section className="mt-6 max-w-sm space-y-4">
      <form action={action} className="space-y-3">
        <label className="block">
          <span className="text-sm">이메일</span>
          <input data-testid="login-email" name="email" type="email" autoComplete="username" required
            className="mt-1 w-full rounded border border-zinc-300 px-2 py-1" />
        </label>
        <label className="block">
          <span className="text-sm">비밀번호</span>
          <input data-testid="login-password" name="password" type="password" autoComplete="current-password" required
            className="mt-1 w-full rounded border border-zinc-300 px-2 py-1" />
        </label>
        <button data-testid="login-submit" type="submit" disabled={pending || !!state.redirectTo}
          className="rounded bg-zinc-900 px-3 py-1.5 text-white disabled:opacity-50">
          로그인
        </button>
      </form>
      <form action={ghAction}>
        <button data-testid="login-github" type="submit" disabled={ghPending} className="rounded border border-zinc-900 px-3 py-1.5">
          깃허브로 로그인
        </button>
      </form>
      <p data-testid="result" aria-live="polite" className="min-h-6 text-sm">{gh.result ?? state.result}</p>
    </section>
  );
}
