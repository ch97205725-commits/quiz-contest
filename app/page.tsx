import { Suspense } from "react";
import { connection } from "next/server";
import { ViewerBar } from "@/components/ViewerBar";
import { createClient } from "@/lib/supabase/server";
import { formatKst } from "@/lib/time";
import { STATUS_KO, statusAt } from "@/lib/viewer-ui";

// 첫 화면: 로그인 영역과 모든 대회 목록(제한 없음, F-LIST-1).
async function ContestList() {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("qz_contests")
    .select("id, title, starts_at, ends_at")
    .order("starts_at", { ascending: false });
  if (error) return <p className="mt-4 text-sm">대회 목록을 불러오지 못했습니다.</p>;
  // 요청마다 한 번 그리는 서버 컴포넌트다(connection() 뒤). 표시용 시각이며 판정은 DB가 한다.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  if (!data || data.length === 0) return <p className="mt-4 text-sm text-zinc-600">아직 대회가 없습니다.</p>;
  return (
    <ul className="mt-4 divide-y divide-zinc-200 rounded border border-zinc-200">
      {data.map((c) => (
        <li key={c.id} className="flex flex-wrap items-baseline gap-x-3 px-3 py-2 text-sm">
          <a data-testid="contest-link" href={`/contests/${c.id}`} className="font-medium underline">{c.title}</a>
          <span className="text-zinc-600">{formatKst(c.starts_at)} ~ {formatKst(c.ends_at)}</span>
          <span className="rounded bg-zinc-100 px-1.5">{STATUS_KO[statusAt(now, c.starts_at, c.ends_at)]}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-semibold">퀴즈 대회</h1>
      <Suspense fallback={<p className="mt-4 text-sm text-zinc-500">불러오는 중…</p>}>
        <ViewerBar />
      </Suspense>
      <h2 className="mt-8 text-lg font-semibold">대회 목록</h2>
      <Suspense fallback={<p className="mt-4 text-sm text-zinc-500">불러오는 중…</p>}>
        <ContestList />
      </Suspense>
    </main>
  );
}
