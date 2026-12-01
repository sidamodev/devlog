'use client';

import { Button } from '@/components/ui/button';
import { CircleAlert, RotateCw } from 'lucide-react';
import Link from 'next/link';
import { useEffect } from 'react';

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section
      role="alert"
      aria-label="오류 안내"
      className="my-10 flex w-full max-w-md flex-col items-center justify-center rounded-xl border border-border/60 bg-card/80 px-6 py-12 text-center shadow-xs"
    >
      <div className="mb-4 flex size-11 items-center justify-center rounded-lg bg-muted/70 text-muted-foreground">
        <CircleAlert className="size-5" aria-hidden="true" />
      </div>
      <h1 className="text-lg font-semibold tracking-tight text-foreground">문제가 발생했습니다</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        일시적인 오류로 페이지를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.
      </p>
      <div className="mt-6 flex items-center gap-2.5">
        <Button asChild variant="outline" className="px-4">
          <Link href="/">홈으로</Link>
        </Button>
        <Button type="button" onClick={() => reset()} className="px-4">
          <RotateCw className="size-4" aria-hidden="true" />
          다시 시도
        </Button>
      </div>
    </section>
  );
}
