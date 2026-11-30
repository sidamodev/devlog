import { AuthRequiredView } from '@/components/auth/auth-required-view';
import PostWriteForm from '@/features/posts/ui/post-write-form';
import { getOnboardedUserOrRedirect } from '@/features/users/server/guards';
import { Suspense } from 'react';

async function WritePageContent() {
  const currentUser = await getOnboardedUserOrRedirect('/write');

  if (!currentUser) {
    return (
      <AuthRequiredView
        redirectTo="/write"
        title="글을 작성하려면 로그인이 필요해요"
        description="로그인하면 바로 글쓰기 화면으로 이동합니다."
      />
    );
  }

  return <PostWriteForm />;
}

const WritePage = () => {
  return (
    <div className="flex w-full max-w-3xl justify-center">
      <Suspense fallback={null}>
        <WritePageContent />
      </Suspense>
    </div>
  );
};
export default WritePage;
