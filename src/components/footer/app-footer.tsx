import Link from 'next/link';

export function AppFooter() {
  return (
    <footer className="mt-2 border-t border-border/50 py-4 sm:mx-6">
      <nav
        aria-label="서비스 정책"
        className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] text-muted-foreground/80"
      >
        <span className="font-medium text-muted-foreground">© devlog</span>
        <span aria-hidden="true">·</span>
        <Link href="/privacy" className="transition-colors hover:text-foreground">
          개인정보처리방침
        </Link>
        <span aria-hidden="true">·</span>
        <Link href="/terms" className="transition-colors hover:text-foreground">
          이용약관
        </Link>
        <span aria-hidden="true">·</span>
        <a href="mailto:sidamo.dev@gmail.com" className="transition-colors hover:text-foreground">
          문의
        </a>
      </nav>
    </footer>
  );
}
