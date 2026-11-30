import { RelativeTime } from '@/components/relative-time';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import type { PostDetail } from '@/features/posts/shared/post.types';
import Link from 'next/link';
import type { ReactNode } from 'react';

type PostHeaderProps = Pick<
  PostDetail,
  'title' | 'description' | 'isGeneratedDescription' | 'author' | 'createdAt' | 'readingTime'
> & {
  tags?: string[];
  actions?: ReactNode;
};

const PostHeader = ({
  title,
  description,
  isGeneratedDescription,
  author,
  createdAt,
  readingTime,
  tags,
  actions,
}: PostHeaderProps) => {
  return (
    <header className="mb-8">
      {tags && tags.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <Badge
              key={tag}
              asChild
              variant="secondary"
              className="rounded-full px-2.5 py-0.5 text-xs font-sans font-medium tracking-wide hover:bg-secondary/80 cursor-pointer"
            >
              <Link href={`/search?q=${encodeURIComponent(tag)}`}>{tag}</Link>
            </Badge>
          ))}
        </div>
      )}

      <h1 className="text-3xl lg:text-4xl font-bold tracking-tight leading-[1.2] text-foreground text-balance">
        {title}
      </h1>

      {!isGeneratedDescription && (
        <p className="mt-3 text-base sm:text-[17px] leading-relaxed text-muted-foreground wrap-break-word">
          {description}
        </p>
      )}

      <div className="mt-6 flex flex-col gap-3 border-b border-border/80 pb-5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href={`/@${author.username}`}
            className="shrink-0 rounded-full overflow-hidden transition hover:brightness-90"
          >
            <Avatar className="size-9 border border-border/50">
              <AvatarImage src={author.image ?? undefined} alt={author.name} />
              <AvatarFallback className="font-sans text-xs font-medium">{author.name.charAt(0)}</AvatarFallback>
            </Avatar>
          </Link>

          <div className="flex min-w-0 flex-col gap-0.5">
            <Link
              href={`/@${author.username}`}
              className="truncate font-sans text-sm font-semibold leading-snug text-foreground hover:underline"
            >
              {author.name}
            </Link>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <RelativeTime date={createdAt} />
              <span aria-hidden="true">·</span>
              <span>{readingTime}분 읽기</span>
            </div>
          </div>
        </div>

        {actions}
      </div>
    </header>
  );
};

export default PostHeader;
