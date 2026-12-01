import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { TopSupporterItem } from '@/features/stats/shared/stats.types';
import { cn } from '@/lib/utils';
import { Users } from 'lucide-react';
import Link from 'next/link';

type TopSupportersCardProps = {
  supporters: TopSupporterItem[];
  className?: string;
};

const getInitial = (name: string, username: string) =>
  (name.trim().charAt(0) || username.charAt(0)).toUpperCase();

export function TopSupportersCard({ supporters, className }: TopSupportersCardProps) {
  return (
    <section aria-label="자주 소통한 독자" className={cn('flex flex-col', className)}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-foreground">자주 소통한 독자</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">좋아요 · 댓글로 반응한 독자</p>
        </div>
        <Users className="size-4 text-muted-foreground/70" aria-hidden="true" />
      </div>

      {supporters.length === 0 ? (
        <div className="mt-6 flex flex-1 flex-col items-center justify-center py-6 text-center">
          <p className="text-xs text-muted-foreground">이 기간에 소통한 독자가 아직 없습니다.</p>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-border/40">
          {supporters.map((supporter) => (
            <li key={supporter.userId} className="py-2.5 first:pt-0 last:pb-0">
              <Link
                href={`/@${supporter.username}`}
                className="group flex items-center justify-between gap-3 rounded-lg transition-colors"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar className="size-8 shrink-0 border border-border/60">
                    <AvatarImage src={supporter.image ?? undefined} alt={supporter.name} />
                    <AvatarFallback className="text-xs font-medium">
                      {getInitial(supporter.name, supporter.username)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-foreground transition-colors group-hover:text-foreground/75">
                      {supporter.name}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">@{supporter.username}</p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-[13px] font-semibold tabular-nums text-foreground">
                    {supporter.total}회
                  </p>
                  <p className="text-[11px] tabular-nums text-muted-foreground">
                    {supporter.likes > 0 ? `좋아요 ${supporter.likes}` : ''}
                    {supporter.likes > 0 && supporter.comments > 0 ? ' · ' : ''}
                    {supporter.comments > 0 ? `댓글 ${supporter.comments}` : ''}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
