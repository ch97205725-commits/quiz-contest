// 시험 결과를 report/test-runs/<날짜-시각>-S13-e2e.md로 남긴다. 기록(annotation)과 오류 첫 줄들만 쓴다.
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import type { FullResult, Reporter, TestCase, TestResult } from "@playwright/test/reporter";

const strip = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, "");
const kst = (d: Date) => new Date(d.getTime() + 9 * 3_600_000).toISOString().replace("T", " ").slice(0, 19);

export default class MdReporter implements Reporter {
  private start = new Date();
  private rows: { title: string; status: string; ms: number; notes: string[]; error: string }[] = [];

  onTestEnd(test: TestCase, result: TestResult) {
    const err = result.errors.map((e) => strip(e.message ?? "")).join("\n").split("\n").filter((l) => l.trim()).slice(0, 12).join("\n");
    this.rows.push({
      title: test.title,
      status: result.status,
      ms: result.duration,
      notes: test.annotations.filter((a) => a.type === "기록").map((a) => a.description ?? ""),
      error: err,
    });
  }

  async onEnd(result: FullResult) {
    if (this.rows.length === 0) return; // --list처럼 시험을 돌리지 않았으면 기록하지 않는다
    let git = "확인 안 함";
    try { git = execSync("git log -1 --oneline", { encoding: "utf8" }).trim(); } catch {}
    const base = (process.env.E2E_BASE_URL ?? "https://quiz-contest-silk.vercel.app").replace(/\/$/, "");
    let sha = "확인 안 함";
    try { sha = (await fetch(`${base}/`).then((r) => r.text())).match(/data-testid="build-sha">([^<]*)/)?.[1] ?? sha; } catch {}
    const mark = (s: string) => (s === "passed" ? "통과" : s === "skipped" ? "건너뜀" : `**실패(${s})**`);
    const out = [
      `# S13 배포 앱 E2E 결과`,
      ``,
      `- 실행: ${kst(this.start)} ~ ${kst(new Date())} (한국 시각), 전체 결과 ${result.status}`,
      `- 대상: ${base} (build-sha \`${sha}\`)`,
      `- 저장소: \`${git}\``,
      `- 명령: \`npx playwright test -c tests/e2e\` (사용자 터미널)`,
      ``,
      `| 시험 | 결과 | 걸린 시간 |`,
      `|---|---|---|`,
      ...this.rows.map((r) => `| ${r.title} | ${mark(r.status)} | ${(r.ms / 1000).toFixed(0)}초 |`),
      ``,
      `## 시험별 기록`,
      ...this.rows.flatMap((r) => [
        ``,
        `### ${r.title} — ${mark(r.status)}`,
        ...r.notes.map((n) => `- ${n}`),
        ...(r.error ? ["", "```", r.error, "```"] : []),
      ]),
      ``,
    ].join("\n");
    const stamp = kst(this.start).replace(/[-:]/g, "").replace(" ", "-").slice(0, 13);
    const file = path.resolve("report/test-runs", `${stamp}-S13-e2e.md`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, out);
    console.log(`\n결과 기록: ${path.relative(process.cwd(), file)}`);
  }
}
