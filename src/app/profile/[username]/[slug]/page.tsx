import { BlockRenderer } from '@/components/block-renderer/block-renderer';
import { getPostCommentsResponse } from '@/features/comments/server/service';
import { PostCommentSection } from '@/features/comments/ui/post-comment-section';
import { getPostDetail } from '@/features/posts/server/service';
import PostContent from '@/features/posts/ui/post-content';
import {
  COMMENT_COMPOSER_INPUT_ID,
  PostHeaderActionBar,
  PostStickyHeaderBar,
} from '@/features/posts/ui/post-engagement-bars';
import PostFooter from '@/features/posts/ui/post-footer';
import PostHeader from '@/features/posts/ui/post-header';
import { PostViewTracker } from '@/features/stats/ui/post-view-tracker';
import { safeDecodeURIComponent } from '@/lib/safe-url';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

type PostDetailPageProps = {
  params: Promise<{ username: string; slug: string }>;
};

const resolvePostDetail = async (params: PostDetailPageProps['params']) => {
  const { username, slug } = await params;
  return getPostDetail({
    slug: safeDecodeURIComponent(slug),
    username: safeDecodeURIComponent(username),
  });
};

export const generateMetadata = async ({ params }: PostDetailPageProps): Promise<Metadata> => {
  const post = await resolvePostDetail(params);

  if (!post) {
    return {
      title: '게시글을 찾을 수 없습니다 | devlog',
    };
  }

  return {
    title: `${post.title} | devlog`,
    description: post.description,
    openGraph: {
      title: post.title,
      description: post.description,
      type: 'article',
      publishedTime: post.createdAt,
      modifiedTime: post.updatedAt,
      ...(post.thumbnail ? { images: [post.thumbnail] } : {}),
    },
  };
};

const PostDetailSkeleton = () => (
  <div aria-hidden="true" className="w-full space-y-6">
    <div className="space-y-4 border-b border-border pb-6">
      <div className="flex gap-2">
        <div className="h-5 w-14 rounded-md bg-muted animate-pulse" />
        <div className="h-5 w-16 rounded-md bg-muted animate-pulse" />
      </div>
      <div className="h-9 w-3/4 rounded-md bg-muted animate-pulse" />
      <div className="h-5 w-1/2 rounded-md bg-muted animate-pulse" />
      <div className="flex items-center gap-2 pt-2">
        <div className="size-10 rounded-full bg-muted animate-pulse" />
        <div className="space-y-1.5">
          <div className="h-4 w-24 rounded bg-muted animate-pulse" />
          <div className="h-3.5 w-32 rounded bg-muted animate-pulse" />
        </div>
      </div>
    </div>
    <div className="space-y-3 pt-2">
      <div className="h-4 w-full rounded bg-muted animate-pulse" />
      <div className="h-4 w-11/12 rounded bg-muted animate-pulse" />
      <div className="h-4 w-4/5 rounded bg-muted animate-pulse" />
      <div className="h-48 w-full rounded-xl bg-muted animate-pulse" />
    </div>
  </div>
);

const PostFooterSkeleton = () => (
  <footer aria-hidden="true" className="mt-10 border-t border-border pt-6 pb-12 sm:pb-16">
    <div className="mb-4 h-5 w-16 rounded bg-muted animate-pulse" />
    <div className="h-[48px] w-full rounded-lg bg-muted/60 animate-pulse" />
  </footer>
);

async function PostFooterContent({
  postId,
  postAuthorId,
  fallbackCommentCount,
}: {
  postId: number;
  postAuthorId: string;
  fallbackCommentCount: number;
}) {
  const initialComments = await getPostCommentsResponse(postId);
  const commentCount = initialComments?.commentCount ?? fallbackCommentCount;

  return (
    <PostFooter>
      <PostCommentSection
        postId={postId}
        postAuthorId={postAuthorId}
        initialCommentCount={commentCount}
        initialComments={initialComments}
        composerInputId={COMMENT_COMPOSER_INPUT_ID}
      />
    </PostFooter>
  );
}

async function PostDetailContent({ params }: PostDetailPageProps) {
  const post = await resolvePostDetail(params);
  if (!post) {
    notFound();
  }

  return (
    <>
      <PostHeader
        title={post.title}
        description={post.description}
        isGeneratedDescription={post.isGeneratedDescription}
        author={post.author}
        createdAt={post.createdAt}
        readingTime={post.readingTime}
        tags={post.tags}
        actions={
          <PostHeaderActionBar
            postId={post.id}
            postAuthorId={post.authorId}
            postTitle={post.title}
            likeCount={post.likeCount}
            commentCount={post.commentCount}
            bookmarkCount={post.bookmarkCount}
          />
        }
      />
      <PostContent>
        <BlockRenderer blocks={post.body} />
      </PostContent>
      <Suspense fallback={<PostFooterSkeleton />}>
        <PostFooterContent
          postId={post.id}
          postAuthorId={post.authorId}
          fallbackCommentCount={post.commentCount}
        />
      </Suspense>
      <PostStickyHeaderBar
        postId={post.id}
        title={post.title}
        likeCount={post.likeCount}
        commentCount={post.commentCount}
        bookmarkCount={post.bookmarkCount}
      />
      <PostViewTracker postId={post.id} />
    </>
  );
}

const PostDetailPage = ({ params }: PostDetailPageProps) => {
  return (
    <article className="mx-0 flex w-full min-w-0 flex-col sm:max-w-3xl sm:px-6">
      <Suspense fallback={<PostDetailSkeleton />}>
        <PostDetailContent params={params} />
      </Suspense>
    </article>
  );
};

export default PostDetailPage;
