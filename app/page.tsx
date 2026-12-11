import { Suspense } from "react";
import { ViewerBar } from "@/components/ViewerBar";

// 첫 화면. 대회 목록은 PLAN S7에서 만든다.
export default function Home() {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-semibold">퀴즈 대회</h1>
      <Suspense fallback={<p className="mt-4 text-sm text-zinc-500">불러오는 중…</p>}>
        <ViewerBar />
      </Suspense>
    </main>
  );
}
