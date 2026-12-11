"use client";

import { ActionForm } from "@/components/ActionResult";
import { sourceOrDraft } from "@/lib/actions/questions";
import type { ActionState } from "@/lib/action-utils";

// AI 초안이 실패하면 손으로 넣는 칸으로 옮겨 안내한다(공고 2.5절 2번, DESIGN 5장 7번).
function scrollOnFail(s: ActionState) {
  if (s.result?.startsWith("실패")) {
    document.getElementById("question-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
    (document.querySelector('[data-testid="question-body"]') as HTMLElement | null)?.focus();
  }
}

export function SourceForm({ contestId, source }: { contestId: string; source: string }) {
  return (
    <ActionForm action={sourceOrDraft} onState={scrollOnFail} className="space-y-2">
      <input type="hidden" name="contestId" value={contestId} />
      <label className="block">
        <span className="text-sm">자료(붙여 넣은 글, 20,000자까지). 근거 문장은 이 글에 그대로 들어 있어야 승인됩니다.</span>
        <textarea data-testid="source-text" name="source" defaultValue={source} rows={8} maxLength={20000}
          className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 text-sm" />
      </label>
      <div className="flex flex-wrap gap-2">
        <button data-testid="source-save" type="submit" name="intent" value="save" className="rounded border border-zinc-900 px-3 py-1.5">자료 저장</button>
        <button data-testid="ai-draft" type="submit" name="intent" value="ai" className="rounded bg-indigo-700 px-3 py-1.5 text-white disabled:opacity-50">AI로 초안 만들기</button>
      </div>
      <p className="text-xs text-zinc-600">AI 초안은 자료를 저장한 뒤 만들며, 승인하기 전에는 응시에 쓰이지 않습니다. 실패하면 아래 문항 칸에 직접 입력하세요.</p>
    </ActionForm>
  );
}
