import { getViewer } from "@/lib/auth";
import { LoginForm } from "@/components/LoginForm";
import { LogoutButton } from "@/components/LogoutButton";
import { ROLE_KO } from "@/lib/viewer-ui";

// 첫 화면의 로그인 영역(DESIGN 4.3절). 쿠키를 읽으므로 <Suspense> 안에서 쓴다.
export async function ViewerBar() {
  const viewer = await getViewer();
  if (!viewer) return <LoginForm />;
  if (!viewer.profile) {
    return (
      <p className="mt-4 text-sm">
        역할을 아직 정하지 않았습니다. <a className="underline" href="/onboarding">역할 정하기</a>
      </p>
    );
  }
  return (
    <section className="mt-4 flex flex-wrap items-center gap-3 text-sm">
      <span>
        <strong>{viewer.profile.displayName}</strong> ({ROLE_KO[viewer.profile.role]})
      </span>
      {viewer.profile.role === "setter" && (
        <a data-testid="contest-new" href="/contests/new" className="rounded bg-zinc-900 px-2 py-1 text-white">
          대회 개최
        </a>
      )}
      <LogoutButton />
    </section>
  );
}
