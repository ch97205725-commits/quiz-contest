"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth";
import { blockedFrom } from "@/lib/result";

export type ActionState = { result: string | null };

const loginSchema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(1).max(200),
});

export async function loginWithPassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { result: "막힘: 이메일과 비밀번호를 넣으세요" };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { result: "실패: 이메일 또는 비밀번호가 맞지 않습니다" };
  const { data: p } = await supabase.from("qz_profiles").select("user_id").eq("user_id", data.user.id).maybeSingle();
  redirect(p ? "/" : "/onboarding");
}

export async function loginWithGithub(): Promise<void> {
  const site = process.env.SITE_URL;
  if (!site) throw new Error("SITE_URL이 없습니다");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "github",
    options: { redirectTo: `${new URL(site).origin}/auth/callback` },
  });
  if (error || !data.url) {
    console.error("[oauth]", error?.message);
    redirect("/login?error=github");
  }
  redirect(data.url);
}

export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

const profileSchema = z.object({
  displayName: z.string().trim().min(1, "표시 이름은 1~30자여야 합니다").max(30, "표시 이름은 1~30자여야 합니다"),
  role: z.enum(["setter", "player"], { message: "역할은 출제자 또는 응시자만 고를 수 있습니다" }),
});

export async function createProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const viewer = await getViewer();
  if (!viewer) return { result: "막힘: 로그인이 필요합니다" };
  if (viewer.profile) return { result: "막힘: 역할은 이미 정했습니다(바꿀 수 없음)" };
  const parsed = profileSchema.safeParse({ displayName: formData.get("displayName"), role: formData.get("role") });
  if (!parsed.success) return { result: `막힘: ${parsed.error.issues[0]?.message ?? "입력이 잘못되었습니다"}` };
  const supabase = await createClient();
  const { error } = await supabase.rpc("qz_create_profile", {
    p_display_name: parsed.data.displayName,
    p_role: parsed.data.role,
  });
  if (error) return { result: blockedFrom(error) };
  redirect("/");
}
