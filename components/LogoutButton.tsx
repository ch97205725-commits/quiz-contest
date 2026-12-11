"use client";

import { useActionState } from "react";
import { logout, type ActionState } from "@/lib/actions/auth";
import { useFullNavigation } from "@/components/useFullNavigation";

export function LogoutButton() {
  const [state, action, pending] = useActionState<ActionState, FormData>(() => logout(), { result: null });
  useFullNavigation(state.redirectTo);
  return (
    <form action={action}>
      <button data-testid="logout" type="submit" disabled={pending || !!state.redirectTo}
        className="rounded border border-zinc-400 px-2 py-1 disabled:opacity-50">
        로그아웃
      </button>
    </form>
  );
}
