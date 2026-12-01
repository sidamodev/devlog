import { AuthRequiredView } from '@/components/auth/auth-required-view';
import { getPostForEdit } from '@/features/posts/server/service';
import PostWriteForm from '@/features/posts/ui/post-write-form';
import { getOnboardedUserOrRedirect } from '@/features/users/server/guards';
import { isPositiveInt } from '@/lib/number';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

type EditPostPageProps = {
  params: Promise<{ postId: string }>;
};

const parsePostId = (raw: string): number | null => {
  if (!/^\d+$/.test(raw)) return null;
  const parsed = Number(raw);
  return isPositiveInt(parsed) ? parsed : null;
};

const EditPostSkeleton = () => (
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

async function EditPostContent({ params }: EditPostPageProps) {
  const { postId: rawPostId } = await params;
  const postId = parsePostId(rawPostId);
  if (postId === null) {
    notFound();
  }

  const editPath = `/write/${postId}`;
  const currentUser = await getOnboardedUserOrRedirect(editPath);

  if (!currentUser) {
    return (
      <AuthRequiredView
        redirectTo={editPath}
        title="게시글을 수정하려면 로그인이 필요합니다"
        description="작성자 계정으로 로그인하면 바로 수정 화면으로 이동합니다."
      />
    );
  }

  const post = await getPostForEdit(postId, currentUser.id);
  if (!post) {
    notFound();
  }

  return (
    <PostWriteForm
      key={`${post.id}-${post.updatedAt}`}
      postId={post.id}
      initialTitle={post.title}
      initialDescription={post.description}
      isGeneratedDescription={post.isGeneratedDescription}
      initialTags={post.tags}
      initialBody={post.body}
    />
  );
}

const EditPostPage = ({ params }: EditPostPageProps) => {
  return (
    <div className="flex w-full justify-center sm:max-w-3xl sm:px-6">
      <Suspense fallback={<EditPostSkeleton />}>
        <EditPostContent params={params} />
      </Suspense>
    </div>
  );
};

export default EditPostPage;
