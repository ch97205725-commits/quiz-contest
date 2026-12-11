"use server";

import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { parseKstInput } from "@/lib/time";
import { blocked, fromDbError, ok, str, type ActionState } from "@/lib/action-utils";

export async function createContest(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const viewer = await getViewer();
  if (!viewer) return blocked("로그인이 필요합니다");
  if (viewer.profile?.role !== "setter") return blocked("출제자만 대회를 열 수 있습니다");
  const title = str(fd, "title").trim();
  if (title.length < 1 || title.length > 100) return blocked("제목은 1~100자여야 합니다");
  const starts = parseKstInput(str(fd, "starts"));
  const ends = parseKstInput(str(fd, "ends"));
  if (!starts || !ends) return blocked("시각 형식(예: 2026-12-15T09:00)");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("qz_create_contest", { p_title: title, p_starts_at: starts, p_ends_at: ends });
  if (error) return fromDbError(error);
  return ok("대회를 만들었습니다", { redirectTo: `/contests/${data as string}` });
}
