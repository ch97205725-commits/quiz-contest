import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Role = "setter" | "player";
export type Viewer = {
  userId: string;
  email: string | null;
  suggestedName: string;
  profile: { displayName: string; role: Role } | null;
} | null;

// 로그인 사용자 확인은 항상 getUser()로 한다(토큰을 Auth 서버로 검증, DESIGN 4.2절).
export const getViewer = cache(async (): Promise<Viewer> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const user = data.user;
  const { data: p } = await supabase
    .from("qz_profiles")
    .select("display_name, role")
    .eq("user_id", user.id)
    .maybeSingle();
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const pick = (k: string) => (typeof meta[k] === "string" ? (meta[k] as string) : "");
  const suggested = (pick("user_name") || pick("preferred_username") || pick("full_name") || pick("name") || "").trim().slice(0, 30);
  return {
    userId: user.id,
    email: user.email ?? null,
    suggestedName: suggested,
    profile: p ? { displayName: p.display_name as string, role: p.role as Role } : null,
  };
});
