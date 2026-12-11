import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";

async function LoginArea({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <LoginForm initialResult={error === "github" ? "실패: 깃허브 로그인을 시작하지 못했습니다" : null} />;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-semibold">로그인</h1>
      <Suspense fallback={null}>
        <LoginArea searchParams={searchParams as Promise<{ error?: string }>} />
      </Suspense>
    </main>
  );
}
