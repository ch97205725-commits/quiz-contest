import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { OnboardingForm } from "@/components/OnboardingForm";

async function Onboarding() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (viewer.profile) redirect("/");
  return <OnboardingForm suggestedName={viewer.suggestedName} />;
}

export default function OnboardingPage() {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-semibold">역할 정하기</h1>
      <Suspense fallback={<p className="mt-4 text-sm text-zinc-500">불러오는 중…</p>}>
        <Onboarding />
      </Suspense>
    </main>
  );
}
