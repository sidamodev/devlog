import { LoginModal } from '@/components/auth/login-modal';
import { Button } from '@/components/ui/button';
import { Lock } from 'lucide-react';
import Link from 'next/link';

type AuthRequiredViewProps = {
  redirectTo: string;
  title?: string;
  description?: string;
};

export function AuthRequiredView({
  redirectTo,
  title = '로그인이 필요한 페이지입니다',
  description = '로그인하면 바로 이전 작업을 이어서 진행할 수 있습니다.',
}: AuthRequiredViewProps) {
  return (
    <section className="my-10 flex w-full max-w-md flex-col items-center justify-center rounded-xl border border-border/60 bg-card/80 px-6 py-12 text-center shadow-xs">
      <div className="mb-4 flex size-11 items-center justify-center rounded-lg bg-muted/70 text-muted-foreground">
        <Lock className="size-5" aria-hidden="true" />
      </div>
      <h1 className="text-lg font-semibold tracking-tight text-foreground">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
      <div className="mt-6 flex items-center gap-2.5">
        <Button asChild variant="outline" className="px-4">
          <Link href="/">홈으로</Link>
        </Button>
        <LoginModal
          redirectTo={redirectTo}
          title={title}
          description={description}
          trigger={
            <Button type="button" className="px-4">
              로그인하기
            </Button>
          }
        />
      </div>
    </section>
  );
}
