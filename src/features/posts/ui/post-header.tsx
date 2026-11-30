import { RelativeTime } from '@/components/relative-time';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import type { PostDetail } from '@/features/posts/shared/post.types';
import Link from 'next/link';
import { LuClock } from 'react-icons/lu';

type PostHeaderProps = Pick<
  PostDetail,
  'title' | 'description' | 'isGeneratedDescription' | 'author' | 'createdAt' | 'readingTime'
> & {
  tags?: string[];
};

const PostHeader = ({
  title,
  description,
  isGeneratedDescription,
  author,
  createdAt,
  readingTime,
  tags,
}: PostHeaderProps) => {
  return (
    <header className="mb-5">
      {/* Tags */}
      {tags && tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {tags.map((tag) => (
            <Badge
              key={tag}
              asChild
              variant="secondary"
              className="text-xs font-sans font-medium tracking-wide hover:bg-secondary/80 cursor-pointer"
            >
              <Link href={`/search?q=${encodeURIComponent(tag)}`}>{tag}</Link>
            </Badge>
          ))}
        </div>
      )}

      {/* Title */}
      <h1 className="text-3xl lg:text-4xl font-bold tracking-tight leading-tight text-foreground mb-4 text-balance">
        {title}
      </h1>

      {!isGeneratedDescription && (
        <p className="sm:text-lg text-muted-foreground mb-4 wrap-break-word">{description}</p>
      )}

      {/* Author Info */}
      <div className="flex items-center gap-2 pt-6 border-t border-border">
        <Link href={`/@${author.username}`} className="hover:brightness-90 transition rounded-full overflow-hidden">
          <Avatar className="h-10 w-10">
            <AvatarImage src={author.image ?? undefined} alt={author.name} />
            <AvatarFallback className="font-sans text-sm">{author.name.charAt(0)}</AvatarFallback>
          </Avatar>
        </Link>

        <div className="flex flex-col">
          <Link
            href={`/@${author.username}`}
            className="font-sans font-medium text-foreground text-sm hover:underline"
          >
            {author.name}
          </Link>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <RelativeTime date={createdAt} />
            <span>·</span>
            <span className="flex items-center gap-0.5">
              <LuClock />
              <span className="tracking-tighter">{readingTime}분 소요</span>
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default PostHeader;
