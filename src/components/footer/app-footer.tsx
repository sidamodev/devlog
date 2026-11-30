import Link from 'next/link';

export function AppFooter() {
  return (
    <footer className="border-t border-border/50 px-4 py-6 sm:ml-20">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-1.5">
          <span className="font-semibold text-foreground/80">devlog</span>
          <span aria-hidden="true">·</span>
          <span>개발자를 위한 기술 블로그</span>
        </p>

        <nav aria-label="서비스 정책" className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link href="/privacy" className="transition-colors hover:text-foreground">
            개인정보처리방침
          </Link>
          <Link href="/terms" className="transition-colors hover:text-foreground">
            이용약관
          </Link>
          <a href="mailto:sidamo.dev@gmail.com" className="transition-colors hover:text-foreground">
            문의
          </a>
        </nav>
      </div>
    </footer>
  );
}
