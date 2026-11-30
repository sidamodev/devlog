import { RelativeTime } from '@/components/relative-time';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { PostSummary } from '@/features/posts/shared/post.types';
import { PostActionBar } from '@/features/posts/ui/post-action-bar';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';

type PostListItemProps = {
  post: PostSummary;
  hideAuthor?: boolean;
  extraActions?: ReactNode;
};

const PostListItem = ({ post, hideAuthor = false, extraActions }: PostListItemProps) => {
  return (
    <article className="flex flex-col">
      <header className="mb-2.5 flex items-center gap-2 text-sm">
        {!hideAuthor ? (
          <>
            <Link
              href={`/@${post.author.username}`}
              className="flex min-w-0 items-center gap-2 hover:underline"
            >
              <Avatar className="size-5 shrink-0 border border-border/50 sm:size-6">
                <AvatarImage src={post.author.image ?? undefined} alt={post.author.name} />
                <AvatarFallback className="text-[11px] font-medium">{post.author.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <span className="truncate text-[13px] font-medium tracking-tight text-foreground sm:text-sm">
                {post.author.name}
              </span>
            </Link>
            <span className="text-xs text-muted-foreground" aria-hidden="true">
              ·
            </span>
          </>
        ) : null}
        <RelativeTime date={post.createdAt} className="shrink-0 text-xs text-muted-foreground" />
      </header>

      <Link
        href={`/@${post.author.username}/${post.slug}`}
        className="group block"
        aria-label={`${post.title} 글 보기`}
      >
        <div className="flex items-start gap-4 sm:gap-6">
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold leading-snug tracking-tight text-foreground transition-colors group-hover:text-foreground/75 sm:text-xl">
              {post.title}
            </h2>
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground wrap-break-word sm:mt-2">
              {post.description}
            </p>
          </div>

          {post.thumbnail ? (
            <figure className="relative h-20 w-24 shrink-0 overflow-hidden rounded-lg border border-border/60 bg-muted/40 sm:h-28 sm:w-40">
              <Image
                src={post.thumbnail}
                alt={post.title}
                fill
                sizes="(max-width: 640px) 96px, 160px"
                className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </figure>
          ) : null}
        </div>
      </Link>

      <footer className="mt-3.5">
        <PostActionBar
          postId={post.id}
          likeCount={post.likeCount}
          commentCount={post.commentCount}
          bookmarkCount={post.bookmarkCount}
          commentHref={`/@${post.author.username}/${post.slug}#comments`}
          extraActions={extraActions}
        />
      </footer>
    </article>
  );
};
export default PostListItem;
