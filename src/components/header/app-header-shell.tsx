'use client';

import { cn } from '@/lib/utils';
import { useEffect, useState, type ReactNode } from 'react';

const SCROLL_THRESHOLD = 8;

type AppHeaderShellProps = {
  children: ReactNode;
};

export function AppHeaderShell({ children }: AppHeaderShellProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let rafId: number | null = null;

    const update = () => {
      rafId = null;
      const next = window.scrollY > SCROLL_THRESHOLD;
      setScrolled((prev) => (prev === next ? prev : next));
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(update);
    };

    scheduleUpdate();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', scheduleUpdate);
    };
  }, []);

  return (
    <header
      id="app-header"
      className={cn(
        'group/header fixed top-0 z-20 flex h-14 w-full items-center justify-between gap-2 border-b px-4 transition-colors duration-200',
        scrolled
          ? 'border-border/70 bg-neutral-50/80 backdrop-blur-xl dark:border-border/80 dark:bg-background/80'
          : 'border-transparent bg-transparent',
      )}
    >
      {children}
    </header>
  );
}
