'use client';
import { useEffect, useState, type ReactNode } from 'react';

const isMswEnabled =
  process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_API_MOCKING === 'true';

const MSWProvider = ({ children }: { children: ReactNode }) => {
  const [isReady, setIsReady] = useState(!isMswEnabled);

  useEffect(() => {
    if (!isMswEnabled) {
      return;
    }

    let cancelled = false;

    const initMsw = async () => {
      const { worker } = await import('@/mocks/browser');
      await worker.start({
        onUnhandledRequest: 'bypass',
      });
      if (!cancelled) {
        setIsReady(true);
      }
    };

    void initMsw();

    return () => {
      cancelled = true;
    };
  }, []);

  if (!isReady) return null;
  return <>{children}</>;
};
export default MSWProvider;
