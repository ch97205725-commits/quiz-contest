import { Suspense } from "react";
import { connection } from "next/server";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/action-utils";
import { formatKst } from "@/lib/time";
import { STATUS_KO, type Status } from "@/lib/viewer-ui";
import { ActionForm, ResultBox, ResultProvider } from "@/components/ActionResult";
import { SourceForm } from "@/components/SourceForm";
import { approveQuestion, deleteQuestion, saveQuestion, unapproveQuestion } from "@/lib/actions/questions";
import { startAttempt } from "@/lib/actions/attempts";

// AI 초안 서버 액션이 이 화면에서 돈다. OpenRouter 시간 제한 45초 + 여유(DESIGN 5장 4번).
export const maxDuration = 60;

type StatusRow = {
  approved_count: number; status: Status; starts_at: string; ends_at: string; reveal_at: string; db_now: string;
  my_role: "setter" | "player" | null; my_attempt_id: string | null; my_state: "in_progress" | "submitted" | "late" | null;
};
type SetterQuestion = {
  id: string; body: string; choices: string[]; correct_choice: number; approved: boolean;
  criterion: string | null; evidence: string | null; evidence_source: string | null; origin: string;
};
type MyAnswers = {
  score: number; is_late: boolean; elapsed: number; revealed: boolean; reveal_at: string;
  rows: { position: number; question_id: string; body: string; choices: string[]; my_choice: number | null; correct_choice?: number }[];
};

const input = "mt-1 w-full rounded border border-zinc-300 px-2 py-1 text-sm";

function Leaderboard({ rows }: { rows: { rank: number; name: string; score: number; elapsed: number }[] }) {
  return (
    <section id="leaderboard" className="mt-8">
      <h2 className="text-lg font-semibold">순위표</h2>
      <p className="text-xs text-zinc-600">제한 시간(5분) 안에 제출한 응시만 보입니다. 같은 점수면 풀이 시간(초)이 짧은 쪽이 앞섭니다.</p>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-zinc-600">아직 순위가 없습니다.</p>
      ) : (
        <table className="mt-2 w-full text-sm">
          <thead><tr className="text-left text-zinc-600"><th>순위</th><th>이름</th><th>점수</th><th>풀이 시간(초)</th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} data-testid="leaderboard-row" className="border-t border-zinc-200">
                <td data-testid="rank">{r.rank}</td>
                <td data-testid="name">{r.name}</td>
                <td data-testid="score">{r.score}</td>
                <td data-testid="elapsed">{r.elapsed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function QuestionDetail({ q }: { q: SetterQuestion }) {
  return (
    <>
      <p className="font-medium whitespace-pre-wrap">{q.body}</p>
      <ol className="mt-1 list-decimal pl-6 text-sm">
        {q.choices.map((c, i) => <li key={i} className={i + 1 === q.correct_choice ? "font-semibold" : ""}>{c}{i + 1 === q.correct_choice ? " (정답)" : ""}</li>)}
      </ol>
      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-2 text-xs text-zinc-700">
        <dt>판단 기준</dt><dd>{q.criterion || "—"}</dd>
        <dt>근거 문장</dt><dd>{q.evidence || "—"}</dd>
        <dt>근거의 출처</dt><dd>{q.evidence_source || "—"}</dd>
        <dt>만든 방법</dt><dd>{q.origin === "ai" ? "AI 초안" : "직접 입력"}</dd>
      </dl>
    </>
  );
}

async function SetterArea({ contestId, status }: { contestId: string; status: StatusRow }) {
  const supabase = await createClient();
  const [{ data: qs }, { data: source }, { data: list }] = await Promise.all([
    supabase.rpc("qz_setter_questions", { p_contest_id: contestId }),
    supabase.rpc("qz_setter_source", { p_contest_id: contestId }),
    supabase.rpc("qz_attempt_list", { p_contest_id: contestId }),
  ]);
  const questions = (qs ?? []) as SetterQuestion[];
  const drafts = questions.filter((q) => !q.approved);
  const approved = questions.filter((q) => q.approved);
  const editable = status.status === "scheduled";
  const hidden = <input type="hidden" name="contestId" value={contestId} />;
  return (
    <section className="mt-8 space-y-6">
      <h2 className="text-lg font-semibold">출제(이 대회의 출제자)</h2>
      <p className="text-sm">승인한 문항 {status.approved_count}개. 승인한 문항이 5~20개일 때만 응시를 시작할 수 있습니다.</p>
      {editable ? (
        <>
          <SourceForm contestId={contestId} source={(source as string | null) ?? ""} />
          <div id="question-form">
            <h3 className="font-semibold">문항 넣기(저장하면 초안)</h3>
            <ActionForm action={saveQuestion} className="mt-2 space-y-2">
              {hidden}
              <label className="block"><span className="text-sm">본문</span>
                <textarea data-testid="question-body" name="body" rows={3} maxLength={1000} required className={input} /></label>
              {[1, 2, 3, 4].map((i) => (
                <label key={i} className="block"><span className="text-sm">선택지 {i}</span>
                  <input data-testid={`question-choice-${i}`} name={`choice${i}`} maxLength={200} required className={input} /></label>
              ))}
              <label className="block"><span className="text-sm">정답 번호</span>
                <select data-testid="question-correct" name="correct" defaultValue="1" className={input}>
                  {[1, 2, 3, 4].map((i) => <option key={i} value={i}>{i}</option>)}
                </select></label>
              <label className="block"><span className="text-sm">판단 기준(가장·최초·최고·제일·최대·최소가 있으면 필수)</span>
                <input data-testid="question-criterion" name="criterion" maxLength={1000} className={input} /></label>
              <label className="block"><span className="text-sm">근거 문장(자료에 그대로 있는 문장)</span>
                <textarea data-testid="question-evidence" name="evidence" rows={2} maxLength={2000} className={input} /></label>
              <label className="block"><span className="text-sm">근거의 출처</span>
                <input data-testid="question-evidence-source" name="evidenceSource" maxLength={500} className={input} /></label>
              <button data-testid="question-save" type="submit" className="rounded bg-zinc-900 px-3 py-1.5 text-white disabled:opacity-50">초안 저장</button>
            </ActionForm>
          </div>
          <div>
            <h3 className="font-semibold">초안 {drafts.length}개</h3>
            <ul className="mt-2 space-y-3">
              {drafts.map((q) => (
                <li key={q.id} className="rounded border border-amber-300 bg-amber-50 p-3">
                  <QuestionDetail q={q} />
                  <div className="mt-2 flex gap-2">
                    <ActionForm action={approveQuestion}>
                      {hidden}<input type="hidden" name="questionId" value={q.id} />
                      <button data-testid="question-approve" type="submit" className="rounded bg-emerald-700 px-3 py-1 text-sm text-white">승인</button>
                    </ActionForm>
                    <ActionForm action={deleteQuestion}>
                      {hidden}<input type="hidden" name="questionId" value={q.id} />
                      <button type="submit" className="rounded border border-zinc-400 px-3 py-1 text-sm">삭제</button>
                    </ActionForm>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : (
        <p className="rounded bg-zinc-100 p-2 text-sm">대회가 시작되어 고칠 수 없습니다.</p>
      )}
      <div>
        <h3 className="font-semibold">승인한 문항 {approved.length}개</h3>
        <ul className="mt-2 space-y-3">
          {approved.map((q) => (
            <li key={q.id} className="rounded border border-emerald-300 p-3">
              <QuestionDetail q={q} />
              {editable && (
                <ActionForm action={unapproveQuestion} className="mt-2">
                  {hidden}<input type="hidden" name="questionId" value={q.id} />
                  <button data-testid="question-unapprove" type="submit" className="rounded border border-zinc-400 px-3 py-1 text-sm">승인 취소</button>
                </ActionForm>
              )}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="font-semibold">응시 목록</h3>
        {(list ?? []).length === 0 ? <p className="text-sm text-zinc-600">아직 응시가 없습니다.</p> : (
          <table className="mt-2 w-full text-sm">
            <thead><tr className="text-left text-zinc-600"><th>이름</th><th>시작</th><th>제출</th><th>지각</th><th>점수</th><th>화면 이탈 횟수</th></tr></thead>
            <tbody>
              {(list as { display_name: string; started_at: string; submitted_at: string | null; is_late: boolean; score: number | null; leave_count: number }[]).map((a, i) => (
                <tr key={i} className="border-t border-zinc-200">
                  <td>{a.display_name}</td><td>{formatKst(a.started_at)}</td>
                  <td>{a.submitted_at ? formatKst(a.submitted_at) : "미제출"}</td>
                  <td>{a.is_late ? "지각" : ""}</td><td>{a.score ?? ""}</td>
                  <td data-testid="leave-count">{a.leave_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}

async function PlayerArea({ contestId, status }: { contestId: string; status: StatusRow }) {
  if (status.my_state === "in_progress") {
    return <section className="mt-8"><a href={`/contests/${contestId}/attempt`} className="rounded bg-zinc-900 px-3 py-1.5 text-white">이어 풀기</a></section>;
  }
  if (status.my_state === null) {
    const reason = status.status === "scheduled" ? "대회가 아직 시작하지 않았습니다." : status.status === "ended" ? "대회가 끝났습니다."
      : status.approved_count < 5 || status.approved_count > 20 ? `승인된 문항이 5~20개일 때만 응시할 수 있습니다(지금 ${status.approved_count}개).` : null;
    return (
      <section className="mt-8">
        {reason ? <p className="text-sm">{reason}</p> : (
          <ActionForm action={startAttempt}>
            <input type="hidden" name="contestId" value={contestId} />
            <p className="mb-2 text-sm">제한 시간은 시작한 때부터 5분입니다. 한 대회에 한 번만 응시할 수 있습니다.</p>
            <button data-testid="start-attempt" type="submit" className="rounded bg-zinc-900 px-3 py-1.5 text-white disabled:opacity-50">응시 시작</button>
          </ActionForm>
        )}
      </section>
    );
  }
  const supabase = await createClient();
  const { data } = await supabase.rpc("qz_my_answers", { p_contest_id: contestId });
  const my = data as MyAnswers | null;
  if (!my) return null;
  return (
    <section className="mt-8">
      <a data-testid="my-answers-link" href="#my-answers" className="text-sm underline">내 답안 보기</a>
      {my.is_late && <p className="mt-2 text-sm">지각 제출(0점)이라 순위표에 들어가지 않습니다.</p>}
      {!my.revealed && <p className="mt-2 text-sm">문항별 결과는 {formatKst(my.reveal_at)}에 공개됩니다.</p>}
      <div id="my-answers" data-testid="my-answers" className="mt-2 rounded border border-zinc-300 p-3">
        <h2 className="font-semibold">내 답안</h2>
        <p className="text-sm">점수 <span data-testid="my-score">{my.score}</span> · 풀이 시간 {my.elapsed}초</p>
        <ol className="mt-2 space-y-2">
          {my.rows.map((r) => (
            <li key={r.question_id} data-testid="my-answer-row" className="border-t border-zinc-200 pt-2 text-sm">
              <p className="whitespace-pre-wrap">{r.position}. {r.body}</p>
              <p>내 선택: <span data-testid="my-choice">{r.my_choice ? `${r.my_choice}. ${r.choices[r.my_choice - 1]}` : "고르지 않음"}</span></p>
              {my.revealed && r.correct_choice != null && (
                <p>정답: <span data-testid="correct-choice">{`${r.correct_choice}. ${r.choices[r.correct_choice - 1]}`}</span></p>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

async function ContestBody({ id }: { id: string }) {
  await connection();
  if (!isUuid(id)) return <p className="mt-4">대회가 없습니다.</p>;
  const supabase = await createClient();
  const viewer = await getViewer();
  const [{ data: contest }, { data: st }, { data: lb }] = await Promise.all([
    supabase.from("qz_contests").select("id, title, setter_id, starts_at, ends_at").eq("id", id).maybeSingle(),
    supabase.rpc("qz_contest_status", { p_contest_id: id }),
    supabase.rpc("qz_leaderboard", { p_contest_id: id }),
  ]);
  const status = (Array.isArray(st) ? st[0] : st) as StatusRow | undefined;
  if (!contest || !status) return <p className="mt-4">대회가 없습니다.</p>;
  const owner = viewer?.userId === contest.setter_id;
  const isPlayer = viewer?.profile?.role === "player";
  return (
    <ResultProvider>
      <h1 className="mt-2 text-2xl font-semibold">{contest.title}</h1>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 text-sm">
        <dt>시작</dt><dd>{formatKst(contest.starts_at)}</dd>
        <dt>종료</dt><dd>{formatKst(contest.ends_at)}</dd>
        <dt>상태</dt><dd>{STATUS_KO[status.status]}</dd>
        <dt>정답 공개</dt><dd>{formatKst(status.reveal_at)}</dd>
      </dl>
      <p className="mt-2 text-sm"><a data-testid="leaderboard-link" href="#leaderboard" className="underline">순위표 보기</a></p>
      <ResultBox className="mt-4" />
      {owner && <SetterArea contestId={id} status={status} />}
      {!owner && isPlayer && <PlayerArea contestId={id} status={status} />}
      {!viewer && <p className="mt-6 text-sm text-zinc-600">응시하려면 <a href="/" className="underline">첫 화면</a>에서 로그인하세요.</p>}
      <Leaderboard rows={(lb ?? []) as { rank: number; name: string; score: number; elapsed: number }[]} />
    </ResultProvider>
  );
}

async function ContestLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ContestBody id={id} />;
}

export default function ContestPage({ params }: PageProps<"/contests/[id]">) {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <p className="text-sm"><a className="underline" href="/">← 첫 화면</a></p>
      <Suspense fallback={<p className="mt-4 text-sm text-zinc-500">불러오는 중…</p>}>
        <ContestLoader params={params} />
      </Suspense>
    </main>
  );
}
