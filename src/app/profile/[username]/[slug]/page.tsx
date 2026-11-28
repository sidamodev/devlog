import { BlockRenderer } from '@/components/block-renderer/block-renderer';
import { getPostDetail } from '@/features/posts/server/service';
import PostContent from '@/features/posts/ui/post-content';
import PostFooter from '@/features/posts/ui/post-footer';
import PostHeader from '@/features/posts/ui/post-header';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

type PostDetailPageProps = {
  params: Promise<{ username: string; slug: string }>;
};

const safeDecode = (value: string): string => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

export const generateMetadata = async ({ params }: PostDetailPageProps): Promise<Metadata> => {
  const { username, slug } = await params;
  const post = await getPostDetail(safeDecode(slug), safeDecode(username));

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

async function PostDetailContent({ params }: PostDetailPageProps) {
  const { username, slug } = await params;
  const post = await getPostDetail(safeDecode(slug), safeDecode(username));
  if (!post) {
    notFound();
  }
  const { body, ...headerProps } = post;

  return (
    <>
      <PostHeader {...headerProps} />
      <PostContent>
        <BlockRenderer blocks={body} />
      </PostContent>
      <PostFooter
        postId={post.id}
        likeCount={post.likeCount}
        commentCount={post.commentCount}
        bookmarkCount={post.bookmarkCount}
      />
    </>
  );
}

const PostDetailPage = ({ params }: PostDetailPageProps) => {
  return (
    <article className="mx-0 flex w-full min-w-0 flex-col md:max-w-3xl">
      <Suspense fallback={<div className="h-96 w-full" aria-hidden="true" />}>
        <PostDetailContent params={params} />
      </Suspense>
    </article>
  );
};

export default PostDetailPage;
