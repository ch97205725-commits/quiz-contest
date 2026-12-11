"use server";

import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { requestDrafts } from "@/lib/ai/openrouter";
import { blocked, fromDbError, isUuid, ok, str, type ActionState } from "@/lib/action-utils";

type Ctx = { ok: false; error: ActionState } | { ok: true; contestId: string; supabase: Awaited<ReturnType<typeof createClient>> };

async function setterContext(fd: FormData): Promise<Ctx> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: blocked("로그인이 필요합니다") };
  if (viewer.profile?.role !== "setter") return { ok: false, error: blocked("출제자만 할 수 있습니다") };
  const contestId = str(fd, "contestId");
  if (!isUuid(contestId)) return { ok: false, error: blocked("대회가 없습니다") };
  return { ok: true, contestId, supabase: await createClient() };
}

// source-save와 ai-draft가 같은 폼을 쓴다. ai-draft는 화면의 자료를 먼저 저장한 뒤 만든다(DESIGN 5장 2번).
export async function sourceOrDraft(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const c = await setterContext(fd);
  if (!c.ok) return str(fd, "intent") === "ai" ? { ...c.error, result: (c.error.result ?? "").replace(/^막힘/, "실패") } : c.error;
  const { contestId, supabase } = c;
  const text = str(fd, "source");
  const ai = str(fd, "intent") === "ai";
  const fail = (why: string) => ok(`실패: ${why}. 아래 문항 칸에 직접 입력하세요`);
  if (text.trim().length > 0) {
    const { error } = await supabase.rpc("qz_save_source", { p_contest_id: contestId, p_text: text });
    if (error) {
      const r = fromDbError(error);
      return ai ? fail(r.result!.replace(/^막힘: /, "")) : r;
    }
  }
  revalidatePath(`/contests/${contestId}`);
  if (!ai) return text.trim().length > 0 ? ok("자료를 저장했습니다") : blocked("자료가 비어 있습니다");

  const { data: source, error: srcErr } = await supabase.rpc("qz_setter_source", { p_contest_id: contestId });
  if (srcErr) return fail(fromDbError(srcErr).result!.replace(/^막힘: /, ""));
  if (typeof source !== "string" || source.trim() === "") return fail("자료를 먼저 넣으세요");

  const { data: callId, error: beginErr } = await supabase.rpc("qz_ai_begin", { p_contest_id: contestId });
  if (beginErr) return fail(fromDbError(beginErr).result!.replace(/^막힘: /, ""));

  let drafts;
  try {
    drafts = await requestDrafts(source, contestId);
  } catch (e) {
    await supabase.rpc("qz_ai_finish", { p_call_id: callId, p_ok: false });
    return fail(e instanceof Error ? e.message : "AI 호출 실패");
  }
  await supabase.rpc("qz_ai_finish", { p_call_id: callId, p_ok: true });

  let saved = 0;
  for (const q of drafts) {
    const { error } = await supabase.rpc("qz_save_question", {
      p_contest_id: contestId, p_body: q.body, p_choices: q.choices, p_correct: q.correct,
      p_criterion: q.criterion, p_evidence: q.evidence, p_evidence_source: q.evidence_source, p_origin: "ai",
    });
    if (!error) saved++;
  }
  revalidatePath(`/contests/${contestId}`);
  if (saved === 0) return fail("AI 초안을 저장하지 못했습니다");
  return ok(`AI 초안 ${saved}개를 만들었습니다. 확인한 뒤 승인하세요`);
}

export async function saveQuestion(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const c = await setterContext(fd);
  if (!c.ok) return c.error;
  const { contestId, supabase } = c;
  const choices = [1, 2, 3, 4].map((i) => str(fd, `choice${i}`));
  const correct = Number(str(fd, "correct"));
  const { error } = await supabase.rpc("qz_save_question", {
    p_contest_id: contestId, p_body: str(fd, "body"), p_choices: choices, p_correct: Number.isInteger(correct) ? correct : 0,
    p_criterion: str(fd, "criterion"), p_evidence: str(fd, "evidence"), p_evidence_source: str(fd, "evidenceSource"), p_origin: "manual",
  });
  if (error) return fromDbError(error);
  revalidatePath(`/contests/${contestId}`);
  return ok("초안을 저장했습니다. 초안 카드에서 승인하세요");
}

async function questionCall(fd: FormData, fn: "qz_approve_question" | "qz_unapprove_question" | "qz_delete_question", done: string): Promise<ActionState> {
  const c = await setterContext(fd);
  if (!c.ok) return c.error;
  const id = str(fd, "questionId");
  if (!isUuid(id)) return blocked("문항이 없습니다");
  const { error } = await c.supabase.rpc(fn, { p_id: id });
  if (error) return fromDbError(error);
  revalidatePath(`/contests/${c.contestId}`);
  return ok(done);
}

export async function approveQuestion(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return questionCall(fd, "qz_approve_question", "승인했습니다");
}
export async function unapproveQuestion(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return questionCall(fd, "qz_unapprove_question", "승인을 취소했습니다");
}
export async function deleteQuestion(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return questionCall(fd, "qz_delete_question", "초안을 지웠습니다");
}
