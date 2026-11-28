import { RelativeTime } from '@/components/relative-time';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { PostSummary } from '@/features/posts/shared/post.types';
import { PostActionBar } from '@/features/posts/ui/post-action-bar';
import Image from 'next/image';
import Link from 'next/link';

type PostListItemProps = {
  post: PostSummary;
  hideAuthor?: boolean;
};

const PostListItem = ({ post, hideAuthor = false }: PostListItemProps) => {
  return (
    <article className="flex flex-col">
      <header className="flex items-center gap-2 text-sm mb-2">
        {!hideAuthor ? (
          <>
            <Link href={`/@${post.author.username}`} className="flex items-center gap-1 hover:underline">
              <Avatar className="size-5 sm:size-6">
                <AvatarImage src={post.author.image ?? undefined} />
                <AvatarFallback>{post.author.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <span className="font-medium tracking-tight text-foreground">{post.author.name}</span>
            </Link>
            <span className="text-muted-foreground">·</span>
          </>
        ) : null}
        <RelativeTime date={post.createdAt} className="text-xs text-muted-foreground" />
      </header>

      <Link href={`/@${post.author.username}/${post.slug}`} className="group" aria-label={`${post.title} 글 보기`}>
        <div className="flex mt-1">
          <div className="flex-1 min-w-0">
            <h2 className="sm:text-lg font-bold group-hover:underline">{post.title}</h2>
            <p className="mt-2 line-clamp-3 text-sm wrap-break-word text-muted-foreground ">{post.description}</p>
          </div>

          {post.thumbnail && (
            <figure className="ml-2 sm:ml-4 relative h-26 w-22 shrink-0 overflow-hidden rounded-sm sm:h-30 sm:w-42 border shadow-lg">
              <Image
                src={post.thumbnail}
                alt={post.title}
                loading="eager"
                fill
                sizes="(max-width: 640px) 180px, 126px"
                className="object-cover transition-opacity group-hover:opacity-80"
              />
            </figure>
          )}
        </div>
      </Link>

      <footer className="mt-3">
        <PostActionBar
          postId={post.id}
          likeCount={post.likeCount}
          commentCount={post.commentCount}
          bookmarkCount={post.bookmarkCount}
          commentHref={`/@${post.author.username}/${post.slug}#comments`}
        />
      </footer>
    </article>
  );
};
export default PostListItem;
