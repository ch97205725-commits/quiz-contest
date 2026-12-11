export const ROLE_KO = { setter: "출제자", player: "응시자" } as const;
export const STATUS_KO = { scheduled: "시작 전", running: "진행 중", ended: "종료" } as const;
export type Status = keyof typeof STATUS_KO;
export function statusAt(now: number, starts: string, ends: string): Status {
  return now < Date.parse(starts) ? "scheduled" : now < Date.parse(ends) ? "running" : "ended";
}
