// 로그인 뒤 돌아갈 경로 검사(DESIGN 4.2절, PRD S-19). 같은 사이트의 경로만 허용하고, 그 밖은 '/'.
export function safeNext(value: string | null | undefined): string {
  if (typeof value !== "string" || value.length === 0 || value.length > 512) return "/";
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/";
  if (/[\u0000-\u001f\u007f]/.test(value)) return "/";
  try {
    const base = "http://same.invalid";
    const u = new URL(value, base);
    if (u.origin !== base) return "/";
    return u.pathname + u.search + u.hash;
  } catch {
    return "/";
  }
}
