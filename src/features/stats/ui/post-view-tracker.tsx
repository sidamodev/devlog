'use client';

import { useEffect } from 'react';

type PostViewTrackerProps = {
  postId: number;
};

const STORAGE_KEY_PREFIX = 'devlog:pv:';
const CLIENT_DEDUP_MS = 30 * 60 * 1000; // 30분
const DWELL_DELAY_MS = 1500;

export function PostViewTracker({ postId }: PostViewTrackerProps) {
  useEffect(() => {
    const storageKey = `${STORAGE_KEY_PREFIX}${postId}`;

    try {
      const rawLastViewed = window.sessionStorage.getItem(storageKey);
      if (rawLastViewed) {
        const lastViewedAt = Number(rawLastViewed);
        if (Number.isFinite(lastViewedAt) && Date.now() - lastViewedAt < CLIENT_DEDUP_MS) {
          return;
        }
      }
    } catch {
      // sessionStorage 접근 불가 환경(프라이빗 브라우징 등)은 서버 쿠키 중복 방지에 위임
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      if (document.visibilityState === 'hidden') return;

      try {
        window.sessionStorage.setItem(storageKey, String(Date.now()));
      } catch {
        // ignore storage errors
      }

      fetch(`/api/posts/${postId}/view`, {
        method: 'POST',
        keepalive: true,
        signal: controller.signal,
      }).catch(() => {
        // 조회수 전송 실패가 읽기 경험을 방해하지 않도록 무시
      });
    }, DWELL_DELAY_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [postId]);

  return null;
}
