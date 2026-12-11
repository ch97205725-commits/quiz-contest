import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";

// OAuth code 교환(DESIGN 4.2절). next는 같은 사이트 경로만(S-19).
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const next = safeNext(url.searchParams.get("next"));
  const to = (path: string) => NextResponse.redirect(new URL(path, url.origin));
  if (!code) return to(next);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    console.error("[callback]", error?.message);
    return to("/login?error=github");
  }
  const { data: p } = await supabase.from("qz_profiles").select("user_id").eq("user_id", data.user.id).maybeSingle();
  return to(p ? next : "/onboarding");
}
