import "server-only";
import { blockedFrom } from "@/lib/result";

// 서버 액션 공통 반환 형식(DESIGN 4.6절). at은 같은 문구가 다시 와도 화면이 새 결과로 알게 한다.
export type ActionState = { result: string | null; redirectTo?: string; at?: number; done?: boolean };

export const ok = (result: string | null, extra: Partial<ActionState> = {}): ActionState => ({ result, at: Date.now(), ...extra });
export const blocked = (reason: string): ActionState => ({ result: `막힘: ${reason}`, at: Date.now() });
export const fromDbError = (error: { message?: string }): ActionState => ({ result: blockedFrom(error), at: Date.now() });

export const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};
export const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
