"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ActionForm, ResultBox, ResultProvider } from "@/components/ActionResult";
import { submitAttempt } from "@/lib/actions/attempts";
import type { ActionState } from "@/lib/action-utils";

export type AttemptView = {
  attempt_id: string; contest_id: string; started_at: string; deadline_at: string; db_now: string;
  submitted: boolean; is_late: boolean | null; leave_count: number;
  questions: { question_id: string; position: number; body: string; choices: { no: number; text: string }[] }[];
};

function Remaining({ deadline, offset }: { deadline: number; offset: number }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now() + offset);
    const t = setInterval(tick, 1000);
    const first = setTimeout(tick, 0);
    return () => { clearInterval(t); clearTimeout(first); };
  }, [offset]);
  if (now === null) return <p className="text-sm">남은 시간 계산 중…</p>;
  const left = Math.floor((deadline - now) / 1000);
  return left > 0
    ? <p className="text-sm">남은 시간 {Math.floor(left / 60)}분 {left % 60}초(서버 시각 기준)</p>
    : <p className="text-sm font-semibold text-red-700">제한 시간 지남 — 지금 내면 지각(0점)으로 기록됩니다.</p>;
}

export function AttemptClient({ view, serverNowAtRender }: { view: AttemptView; serverNowAtRender: number }) {
  const [leaveCount, setLeaveCount] = useState(view.leave_count);
  const [done, setDone] = useState(view.submitted);
  const offsetRef = useRef<number | null>(null);
  const [offset, setOffset] = useState(0);
  const key = `attempt:${view.attempt_id}`;

  // 서버 시각과 브라우저 시각의 차이(남은 시간 표시에만 씀)
  useEffect(() => {
    if (offsetRef.current === null) {
      offsetRef.current = serverNowAtRender - Date.now();
      const id = setTimeout(() => setOffset(offsetRef.current ?? 0), 0);
      return () => clearTimeout(id);
    }
  }, [serverNowAtRender]);

  // 고른 답 복원(편의, 판정과 무관)
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) ?? "{}") as Record<string, string>;
      for (const [q, v] of Object.entries(saved)) {
        const el = document.querySelector<HTMLInputElement>(`input[name="q_${q}"][value="${v}"]`);
        if (el) el.checked = true;
      }
    } catch {}
  }, [key]);

  // 화면 이탈 기록(DESIGN 4.4절): 「있음 → 떠남」으로 바뀔 때만 1번. 떠난 상태는 sessionStorage에 두어 페이지가 다시 열려도 이어진다.
  useEffect(() => {
    const id = view.attempt_id;
    const awayKey = `attempt-away:${id}`;
    const visKey = `attempt-visible:${id}`;
    const tab = Math.random().toString(36).slice(2);
    const ss = {
      get: () => { try { return sessionStorage.getItem(awayKey) === "1"; } catch { return false; } },
      set: () => { try { sessionStorage.setItem(awayKey, "1"); } catch {} },
      clear: () => { try { sessionStorage.removeItem(awayKey); } catch {} },
    };
    if (done) { ss.clear(); return; }

    const send = () => {
      fetch(`/api/attempts/${id}/leave`, { method: "POST", keepalive: true })
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { leave_count?: number } | null) => { if (j && typeof j.leave_count === "number") setLeaveCount(j.leave_count); })
        .catch(() => {});
    };
    const markVisible = (state: "visible" | "hidden") => {
      try {
        if (state === "visible") localStorage.setItem(visKey, JSON.stringify({ tab, state }));
        else {
          const v = JSON.parse(localStorage.getItem(visKey) ?? "null") as { tab: string } | null;
          if (!v || v.tab === tab) localStorage.setItem(visKey, JSON.stringify({ tab, state }));
        }
      } catch {}
    };
    const otherTabVisible = () => {
      try {
        const v = JSON.parse(localStorage.getItem(visKey) ?? "null") as { tab: string; state: string } | null;
        return !!v && v.tab !== tab && v.state === "visible";
      } catch { return false; }
    };

    let awayBy: "hidden" | "blur" | null = null;
    let unloading = false;
    let pending: ReturnType<typeof setTimeout> | undefined;
    let unloadTimer: ReturnType<typeof setTimeout> | undefined;
    let presentTimer: ReturnType<typeof setTimeout> | undefined;
    const isAway = () => document.visibilityState === "hidden" || !document.hasFocus();
    const cancelPending = () => { clearTimeout(pending); pending = undefined; };
    const cancelPresent = () => { clearTimeout(presentTimer); presentTimer = undefined; };

    // 돌아옴: 1초 동안 계속 있으면 떠난 상태를 지운다(세지 않음). 그 안에 다시 떠나면 같은 떠남으로 본다(포커스 깜빡임 대비).
    const present = () => {
      cancelPending();
      markVisible("visible");
      if (presentTimer) return;
      presentTimer = setTimeout(() => {
        presentTimer = undefined;
        if (document.visibilityState !== "visible" || (awayBy === "blur" && !document.hasFocus())) return;
        awayBy = null;
        ss.clear();
      }, 1000);
    };
    // 응시 화면이 열려 보이면 돌아온 것이다(새로 고침·뒤로 가기·다시 들어옴 모두 세지 않음)
    if (document.visibilityState === "visible") present();

    const startAway = (by: "hidden" | "blur") => {
      cancelPresent();
      if (by === "hidden") { awayBy = "hidden"; markVisible("hidden"); } else if (!awayBy) awayBy = "blur";
      if (unloading || pending || ss.get()) return;
      pending = setTimeout(() => {
        pending = undefined;
        if (unloading || ss.get() || !isAway() || otherTabVisible()) return;
        ss.set();  // 있음 → 떠남: 이때만 센다
        send();
      }, 1000);
    };
    const comeBack = (by: "visible" | "focus") => {
      if (document.visibilityState !== "visible") return;
      if (by === "focus" || awayBy === "hidden" || document.hasFocus()) present();
      else markVisible("visible");
    };
    const onVis = () => (document.visibilityState === "hidden" ? startAway("hidden") : comeBack("visible"));
    const onBlur = () => startAway("blur");
    const onFocus = () => comeBack("focus");
    const onBeforeUnload = () => {
      unloading = true;
      cancelPending();
      cancelPresent();
      clearTimeout(unloadTimer);
      // 이동이 취소되어 페이지가 남으면 표시를 지운다(페이지가 내려가면 이 타이머는 돌지 않는다)
      unloadTimer = setTimeout(() => { unloading = false; }, 1000);
    };
    // pagehide는 세지 않는다. 떠난 상태는 sessionStorage에 이미 있다.
    const onPageHide = () => { onBeforeUnload(); markVisible("hidden"); };
    const onPageShow = (e: PageTransitionEvent) => {
      unloading = false;
      clearTimeout(unloadTimer);
      if (e.persisted && document.visibilityState === "visible") present();
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      cancelPending();
      cancelPresent();
      clearTimeout(unloadTimer);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [done, view.attempt_id]);

  const onState = useCallback((s: ActionState) => {
    if (s.done) {
      setDone(true);
      try { sessionStorage.removeItem(key); } catch {}
    }
  }, [key]);

  const remember = (e: React.ChangeEvent<HTMLFormElement>) => {
    const t = e.target as unknown as HTMLInputElement;
    if (t.type !== "radio" || !t.name.startsWith("q_")) return;
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) ?? "{}") as Record<string, string>;
      saved[t.name.slice(2)] = t.value;
      sessionStorage.setItem(key, JSON.stringify(saved));
    } catch {}
  };

  return (
    <ResultProvider>
      {!done && <Remaining deadline={Date.parse(view.deadline_at)} offset={offset} />}
      <p className="mt-1 text-sm">응시 화면을 {leaveCount}번 벗어났습니다. 이 횟수는 출제자에게 보입니다.</p>
      <ResultBox className="mt-3" />
      {done ? (
        <p className="mt-4 text-sm">
          답안을 냈습니다. <a data-testid="my-answers-link" className="underline" href={`/contests/${view.contest_id}#my-answers`}>내 답안과 점수 보기</a>
        </p>
      ) : (
        <ActionForm action={submitAttempt} onState={onState} className="mt-4 space-y-4">
          <input type="hidden" name="attemptId" value={view.attempt_id} />
          <input type="hidden" name="contestId" value={view.contest_id} />
          <div onChange={remember as unknown as React.FormEventHandler<HTMLDivElement>} className="space-y-4">
            {view.questions.map((q) => (
              <div key={q.question_id} data-testid="attempt-question" className="rounded border border-zinc-300 p-3">
                <p className="whitespace-pre-wrap font-medium">{q.position}. {q.body}</p>
                <div className="mt-2 space-y-1">
                  {q.choices.map((c) => (
                    <label key={c.no} className="flex items-center gap-2 text-sm">
                      <input data-testid="answer-choice" type="radio" name={`q_${q.question_id}`} value={c.no} />
                      {c.text}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <button data-testid="submit-answers" type="submit" className="rounded bg-zinc-900 px-4 py-2 text-white disabled:opacity-50">답안 제출</button>
        </ActionForm>
      )}
    </ResultProvider>
  );
}
