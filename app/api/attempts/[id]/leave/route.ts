import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/action-utils";

// 이탈 기록(DESIGN 4.4절). 서버 액션이 아니므로 Origin을 직접 검사한다(S-26).
export async function POST(request: NextRequest, ctx: RouteContext<"/api/attempts/[id]/leave">) {
  const site = process.env.SITE_URL;
  const origin = request.headers.get("origin");
  if (!site || !origin || origin !== new URL(site).origin) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await ctx.params;
  if (!isUuid(id)) return NextResponse.json({ error: "막힘: 본인 응시가 아닙니다" }, { status: 400 });
  const supabase = await createClient();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return NextResponse.json({ error: "막힘: 로그인이 필요합니다" }, { status: 401 });
  const { data, error } = await supabase.rpc("qz_record_leave", { p_attempt_id: id });
  if (error) {
    const msg = error.message.startsWith("BLOCKED:") ? `막힘: ${error.message.slice(8)}` : "막힘: 처리할 수 없는 요청";
    return NextResponse.json({ error: msg }, { status: 409 });
  }
  return NextResponse.json({ leave_count: data });
}
