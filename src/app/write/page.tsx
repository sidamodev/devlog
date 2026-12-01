import { AuthRequiredView } from '@/components/auth/auth-required-view';
import PostWriteForm from '@/features/posts/ui/post-write-form';
import { getOnboardedUserOrRedirect } from '@/features/users/server/guards';
import { Suspense } from 'react';

const WritePageSkeleton = () => (
  <div aria-hidden="true" className="flex w-full flex-col gap-4 pt-2 sm:pt-4">
    <div className="h-11 w-3/4 rounded-lg bg-muted animate-pulse" />
    <div className="h-5 w-1/2 rounded bg-muted/80 animate-pulse" />
    <div className="h-7 w-40 rounded-md bg-muted/70 animate-pulse" />
    <div className="my-1 h-px w-full bg-border" />
    <div className="space-y-3 pt-1">
      <div className="h-4 w-full rounded bg-muted animate-pulse" />
      <div className="h-4 w-5/6 rounded bg-muted animate-pulse" />
      <div className="h-4 w-2/3 rounded bg-muted animate-pulse" />
    </div>
  </div>
);

async function WritePageContent() {
  const currentUser = await getOnboardedUserOrRedirect('/write');

  if (!currentUser) {
    return (
      <AuthRequiredView
        redirectTo="/write"
        title="글을 작성하려면 로그인이 필요합니다"
        description="로그인하면 바로 글쓰기 화면으로 이동합니다."
      />
    );
  }

  return <PostWriteForm />;
}

const WritePage = () => {
  return (
    <div className="flex w-full justify-center sm:max-w-3xl sm:px-6">
      <Suspense fallback={<WritePageSkeleton />}>
        <WritePageContent />
      </Suspense>
    </div>
  );
};
export default WritePage;
