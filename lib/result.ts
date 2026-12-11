import "server-only";

// DB 오류 → 화면의 result 문구(DESIGN 4.6절). 내부 오류 내용은 서버 로그에만 남긴다(S-22).
export function blockedFrom(error: { message?: string } | null | undefined): string {
  const msg = error?.message ?? "";
  if (msg.startsWith("BLOCKED:")) return `막힘: ${msg.slice("BLOCKED:".length)}`;
  console.error("[db]", msg);
  return "막힘: 처리할 수 없는 요청";
}
