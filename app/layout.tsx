import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "퀴즈 대회",
  description: "공정한 온라인 퀴즈 대회",
};

// 하단 표지(공고 2.6.9항, DESIGN 6장). 로그인 전 첫 화면을 포함한 모든 화면에 보인다.
// NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA는 Vercel이 빌드 때 넣는다. 로컬 빌드에서는 'local'.
const BUILD_SHA = (process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7);
const SUBMITTER = "1990 최현지";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <div className="flex-1">{children}</div>
        <footer className="border-t border-zinc-200 px-4 py-3 text-xs text-zinc-500 flex gap-3">
          <span>
            판 <span data-testid="build-sha">{BUILD_SHA}</span>
          </span>
          <span data-testid="submitter">{SUBMITTER}</span>
        </footer>
      </body>
    </html>
  );
}
