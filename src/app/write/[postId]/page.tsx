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
        title="게시글을 수정하려면 로그인이 필요해요"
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
    <div className="flex w-full max-w-3xl justify-center">
      <Suspense fallback={null}>
        <EditPostContent params={params} />
      </Suspense>
    </div>
  );
};

export default EditPostPage;
