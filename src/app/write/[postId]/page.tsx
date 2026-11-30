import { getPostForEdit } from '@/features/posts/server/service';
import PostWriteForm from '@/features/posts/ui/post-write-form';
import { getCurrentUser } from '@/features/users/server/service';
import { notFound, redirect } from 'next/navigation';
import { Suspense } from 'react';

type EditPostPageProps = {
  params: Promise<{ postId: string }>;
};

const parsePostId = (raw: string): number | null => {
  if (!/^\d+$/.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
};

async function EditPostContent({ params }: EditPostPageProps) {
  const [{ postId: rawPostId }, currentUser] = await Promise.all([params, getCurrentUser()]);

  if (!currentUser) {
    redirect('/');
  }

  if (!currentUser.username) {
    redirect('/onboarding/username');
  }

  const postId = parsePostId(rawPostId);
  if (postId === null) {
    notFound();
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
