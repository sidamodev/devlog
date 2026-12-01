import { Button } from '@/components/ui/button';
import { FileQuestion } from 'lucide-react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <section
      aria-label="페이지를 찾을 수 없음"
      className="my-10 flex w-full max-w-md flex-col items-center justify-center rounded-xl border border-border/60 bg-card/80 px-6 py-12 text-center shadow-xs"
    >
      <div className="mb-4 flex size-11 items-center justify-center rounded-lg bg-muted/70 text-muted-foreground">
        <FileQuestion className="size-5" aria-hidden="true" />
      </div>
      <p className="font-mono text-xs font-medium tracking-widest text-muted-foreground/80">404</p>
      <h1 className="mt-1.5 text-lg font-semibold tracking-tight text-foreground">페이지를 찾을 수 없습니다</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        주소가 잘못되었거나 삭제된 게시글일 수 있습니다.
      </p>
      <div className="mt-6 flex items-center gap-2.5">
        <Button asChild variant="outline" className="px-4">
          <Link href="/search">검색하기</Link>
        </Button>
        <Button asChild className="px-4">
          <Link href="/">홈으로</Link>
        </Button>
      </div>
    </section>
  );
}
