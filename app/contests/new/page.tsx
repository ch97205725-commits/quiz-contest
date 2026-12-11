import { Suspense } from "react";
import { connection } from "next/server";
import { getViewer } from "@/lib/auth";
import { toKstInputValue } from "@/lib/time";
import { createContest } from "@/lib/actions/contests";
import { ActionForm, ResultBox, ResultProvider } from "@/components/ActionResult";

async function NewContest() {
  await connection();
  const viewer = await getViewer();
  const denied = !viewer ? "막힘: 로그인이 필요합니다" : viewer.profile?.role !== "setter" ? "막힘: 출제자만 대회를 열 수 있습니다" : null;
  if (denied) {
    return (
      <ResultProvider initial={denied}>
        <ResultBox className="mt-4" />
        <p className="mt-4 text-sm"><a className="underline" href="/">첫 화면으로</a></p>
      </ResultProvider>
    );
  }
  // 요청마다 한 번 그리는 서버 컴포넌트다(connection() 뒤). 표시용 시각이며 판정은 DB가 한다.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  return (
    <ResultProvider>
      <ActionForm action={createContest} className="mt-6 max-w-md space-y-3">
        <label className="block">
          <span className="text-sm">대회 이름(1~100자)</span>
          <input data-testid="contest-title" name="title" required maxLength={100} className="mt-1 w-full rounded border border-zinc-300 px-2 py-1" />
        </label>
        <label className="block">
          <span className="text-sm">시작 시각(한국 시각)</span>
          <input data-testid="contest-starts" name="starts" type="datetime-local" required
            defaultValue={toKstInputValue(new Date(now + 10 * 60_000))} className="mt-1 w-full rounded border border-zinc-300 px-2 py-1" />
        </label>
        <label className="block">
          <span className="text-sm">종료 시각(한국 시각, 길이 6분~24시간)</span>
          <input data-testid="contest-ends" name="ends" type="datetime-local" required
            defaultValue={toKstInputValue(new Date(now + 70 * 60_000))} className="mt-1 w-full rounded border border-zinc-300 px-2 py-1" />
        </label>
        <button data-testid="contest-save" type="submit" className="rounded bg-zinc-900 px-3 py-1.5 text-white disabled:opacity-50">저장</button>
      </ActionForm>
      <ResultBox className="mt-4 max-w-md" />
    </ResultProvider>
  );
}

export default function NewContestPage() {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <p className="text-sm"><a className="underline" href="/">← 첫 화면</a></p>
      <h1 className="mt-2 text-2xl font-semibold">대회 개최</h1>
      <Suspense fallback={<p className="mt-4 text-sm text-zinc-500">불러오는 중…</p>}>
        <NewContest />
      </Suspense>
    </main>
  );
}
