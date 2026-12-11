import { Suspense } from "react";
import { connection } from "next/server";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/action-utils";
import { AttemptClient, type AttemptView } from "@/components/AttemptClient";

// 응시 화면. 본인 응시를 이어 푼다(이 화면에서 응시를 만들지 않음, DESIGN 4.3절).
async function Attempt({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const back = <p className="mt-4 text-sm"><a className="underline" href={isUuid(id) ? `/contests/${id}` : "/"}>대회 화면으로</a></p>;
  if (!isUuid(id)) return back;
  const viewer = await getViewer();
  if (!viewer) return <><p className="mt-4 text-sm">로그인이 필요합니다.</p>{back}</>;
  const supabase = await createClient();
  const { data: st } = await supabase.rpc("qz_contest_status", { p_contest_id: id });
  const status = (Array.isArray(st) ? st[0] : st) as { my_attempt_id: string | null } | undefined;
  if (!status?.my_attempt_id) return <><p className="mt-4 text-sm">이 대회에 시작한 응시가 없습니다. 대회 화면에서 응시를 시작하세요.</p>{back}</>;
  const { data, error } = await supabase.rpc("qz_attempt_view", { p_attempt_id: status.my_attempt_id });
  if (error || !data) return <><p className="mt-4 text-sm">응시를 불러오지 못했습니다.</p>{back}</>;
  const view = data as AttemptView;
  return <AttemptClient view={view} serverNowAtRender={Date.parse(view.db_now)} />;
}

export default function AttemptPage({ params }: PageProps<"/contests/[id]/attempt">) {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-semibold">응시</h1>
      <Suspense fallback={<p className="mt-4 text-sm text-zinc-500">불러오는 중…</p>}>
        <Attempt params={params} />
      </Suspense>
    </main>
  );
}
