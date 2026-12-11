// 시각 입력은 한국 시각으로 해석한다(DESIGN 4.5절, 공고 2.6.10항). 서버·브라우저 시간대에 영향받지 않는다.
const RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2})?$/;

function validCalendar(y: number, mo: number, d: number, h: number, mi: number, s: number) {
  if (mo < 1 || mo > 12 || d < 1 || h > 23 || mi > 59 || s > 59) return false;
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

/** 시각 글을 ISO(UTC)로. 시간대가 없으면 +09:00. 형식이 틀리면 null. */
export function parseKstInput(input: string | null | undefined): string | null {
  if (typeof input !== "string") return null;
  const m = RE.exec(input.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi, s = "00", ms = "0", tz] = m;
  if (!validCalendar(+y, +mo, +d, +h, +mi, +s)) return null;
  if (tz && tz !== "Z") {
    const [oh, om] = tz.slice(1).split(":").map(Number);
    if (oh > 14 || om > 59) return null;
  }
  const iso = `${y}-${mo}-${d}T${h}:${mi}:${s}.${ms.padEnd(3, "0")}${tz ?? "+09:00"}`;
  const t = new Date(iso);
  return Number.isNaN(t.getTime()) ? null : t.toISOString();
}

const fmt = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
});

/** 화면 표시용 한국 시각. */
export function formatKst(value: string | Date): string {
  return `${fmt.format(new Date(value))} (한국 시각)`;
}

/** datetime-local 칸의 기본값(YYYY-MM-DDTHH:mm, 한국 시각). */
export function toKstInputValue(value: Date): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hour12: false,
    }).formatToParts(value).map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour === "24" ? "00" : p.hour}:${p.minute}`;
}
