import PostWriteForm from '@/features/posts/ui/post-write-form';
import { getCurrentUser } from '@/features/users/server/service';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';

async function WritePageContent() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    redirect('/');
  }

  if (!currentUser.username) {
    redirect('/onboarding/username');
  }

  return <PostWriteForm />;
}

const WritePage = () => {
  return (
    <div className="flex w-full justify-center overflow-clip sm:max-w-2xl">
      <Suspense fallback={null}>
        <WritePageContent />
      </Suspense>
    </div>
  );
};
export default WritePage;
