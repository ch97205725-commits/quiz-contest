"use server";

import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { blocked, fromDbError, isUuid, ok, str, type ActionState } from "@/lib/action-utils";

export async function startAttempt(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const viewer = await getViewer();
  if (!viewer) return blocked("로그인이 필요합니다");
  const contestId = str(fd, "contestId");
  if (!isUuid(contestId)) return blocked("대회가 없습니다");
  const supabase = await createClient();
  const { error } = await supabase.rpc("qz_start_attempt", { p_contest_id: contestId });
  if (error) return fromDbError(error);
  return ok("응시를 시작했습니다", { redirectTo: `/contests/${contestId}/attempt` });
}

// 채점은 DB 함수가 한다(DESIGN 3.7절). 점수·시각은 보내지 않는다.
export async function submitAttempt(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const viewer = await getViewer();
  if (!viewer) return blocked("로그인이 필요합니다");
  const attemptId = str(fd, "attemptId");
  const contestId = str(fd, "contestId");
  if (!isUuid(attemptId) || !isUuid(contestId)) return blocked("본인 응시가 아닙니다");
  const answers: { question_id: string; choice: number }[] = [];
  for (const [k, v] of fd.entries()) {
    if (k.startsWith("q_") && typeof v === "string" && isUuid(k.slice(2))) {
      const n = Number(v);
      if (Number.isInteger(n)) answers.push({ question_id: k.slice(2), choice: n });
    }
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("qz_submit_attempt", { p_attempt_id: attemptId, p_answers: answers });
  if (error) return fromDbError(error);
  revalidatePath(`/contests/${contestId}`);
  const r = data as { kind: "submitted" | "late"; score: number };
  return r.kind === "late"
    ? ok("지각: 제한 시간(5분)이 지나 0점으로 기록했습니다", { done: true })
    : ok(`제출: 점수 ${r.score}`, { done: true });
}
