"use client";

import { useEffect } from "react";

// 서버 액션이 돌려준 redirectTo로 전체 페이지 이동을 한다(DESIGN 4.1절, 사례 6).
// 클라이언트 이동은 이전 화면을 숨긴 채 DOM에 남겨 채점 표지가 겹치기 때문이다.
export function useFullNavigation(redirectTo: string | undefined) {
  useEffect(() => {
    if (redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")) {
      window.location.assign(redirectTo);
    }
  }, [redirectTo]);
}
