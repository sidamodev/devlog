import { requireUser } from '@/features/users/server/guards';
import { buildUsernameBaseCandidates } from '@/features/users/shared/username.utils';
import { UsernameOnboardingForm } from '@/features/users/ui/username-onboarding-form';
import { resolvePostAuthDestination, sanitizeRedirectPath } from '@/lib/auth-redirect';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';

type UsernameOnboardingPageProps = {
  searchParams: Promise<{ next?: string }>;
};

async function UsernameOnboardingContent({ searchParams }: UsernameOnboardingPageProps) {
  const [{ next: rawNext }, currentUser] = await Promise.all([searchParams, requireUser('/')]);
  const safeNext = sanitizeRedirectPath(rawNext);

  if (currentUser.username) {
    redirect(resolvePostAuthDestination(safeNext, currentUser.username));
  }

  const suggestedUsername = buildUsernameBaseCandidates(currentUser)[0] ?? 'user';

  return (
    <div className="w-full rounded-3xl border border-border/50 bg-background/90 p-8 shadow-sm">
      <div className="mb-8 space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">아이디 설정</h1>
        <p className="text-sm leading-6 text-muted-foreground">
          공개 프로필과 글 URL에 사용할 아이디를 먼저 정해주세요.
        </p>
      </div>

      <UsernameOnboardingForm
        initialUsername={suggestedUsername ?? 'user'}
        displayName={currentUser.name ?? '사용자'}
        nextPath={safeNext}
      />
    </div>
  );
}

const UsernameOnboardingPage = ({ searchParams }: UsernameOnboardingPageProps) => {
  return (
    <section className="flex w-full max-w-lg justify-center py-10">
      <Suspense fallback={null}>
        <UsernameOnboardingContent searchParams={searchParams} />
      </Suspense>
    </section>
  );
};

export default UsernameOnboardingPage;
