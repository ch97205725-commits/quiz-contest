import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { LoginForm } from "@/components/LoginForm";
import { LogoutButton } from "@/components/LogoutButton";

const ROLE_KO = { setter: "출제자", player: "응시자" } as const;

// 첫 화면의 로그인 영역(DESIGN 4.3절). 쿠키를 읽으므로 <Suspense> 안에서 쓴다.
export async function ViewerBar() {
  const viewer = await getViewer();
  if (!viewer) return <LoginForm />;
  if (!viewer.profile) redirect("/onboarding");
  return (
    <section className="mt-4 flex items-center gap-3 text-sm">
      <span>
        <strong>{viewer.profile.displayName}</strong> ({ROLE_KO[viewer.profile.role]})
      </span>
      <LogoutButton />
    </section>
  );
}
