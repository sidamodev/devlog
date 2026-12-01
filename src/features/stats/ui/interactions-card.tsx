import type { MyStatsResponse } from '@/features/stats/shared/stats.types';
import { AiOutlineLike } from 'react-icons/ai';
import { LuBookmark, LuMessageCircle } from 'react-icons/lu';
import { DeltaBadge } from './delta-badge';

type InteractionsCardProps = {
  overview: MyStatsResponse['overview'];
};

export function InteractionsCard({ overview }: InteractionsCardProps) {
  const total = overview.engagements.current;
  const likes = overview.likes.current;
  const comments = overview.comments.current;
  const bookmarks = overview.bookmarks.current;

  const getShare = (value: number) => (total > 0 ? Math.round((value / total) * 100) : 0);
  const likesShare = getShare(likes);
  const commentsShare = getShare(comments);
  const bookmarksShare = getShare(bookmarks);

  const insight = (() => {
    if (total === 0) {
      return '독자 반응이 쌓이면 좋아요·댓글·북마크 성향을 분석해 드려요.';
    }
    if (bookmarks > 0 && bookmarksShare >= 35) {
      return `북마크 비중이 ${bookmarksShare}%로, 다시 찾아보는 레퍼런스 성격이 강해요.`;
    }
    if (comments > 0 && commentsShare >= 30) {
      return `댓글 비중이 ${commentsShare}%로, 독자와 활발한 대화가 이어지고 있어요.`;
    }
    if (overview.engagementRate !== null) {
      return `조회수 대비 반응률은 ${overview.engagementRate}%예요.`;
    }
    return `좋아요가 전체 반응의 ${likesShare}%를 차지하고 있어요.`;
  })();

  const rows = [
    {
      key: 'likes',
      label: '좋아요',
      icon: AiOutlineLike,
      dotClass: 'bg-foreground',
      summary: overview.likes,
      share: likesShare,
    },
    {
      key: 'comments',
      label: '댓글',
      icon: LuMessageCircle,
      dotClass: 'bg-foreground/50',
      summary: overview.comments,
      share: commentsShare,
    },
    {
      key: 'bookmarks',
      label: '북마크',
      icon: LuBookmark,
      dotClass: 'bg-foreground/22',
      summary: overview.bookmarks,
      share: bookmarksShare,
    },
  ] as const;

  return (
    <section
      aria-label="상호작용 구성"
      className="flex flex-col justify-between rounded-2xl border border-border/60 bg-card/90 p-5"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-foreground">상호작용</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">좋아요 · 댓글 · 북마크 구성</p>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-lg font-bold tabular-nums text-foreground">
              {total.toLocaleString('ko-KR')}
            </span>
            <DeltaBadge summary={overview.engagements} compact />
          </div>
        </div>

        {/* 분절 필 바 */}
        <div
          className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-muted/70"
          role="presentation"
        >
          {total > 0 ? (
            <>
              {likes > 0 ? (
                <div
                  style={{ width: `${(likes / total) * 100}%` }}
                  className="h-full bg-foreground transition-all duration-300 first:rounded-l-full last:rounded-r-full"
                />
              ) : null}
              {comments > 0 ? (
                <div
                  style={{ width: `${(comments / total) * 100}%` }}
                  className="h-full bg-foreground/50 transition-all duration-300 first:rounded-l-full last:rounded-r-full"
                />
              ) : null}
              {bookmarks > 0 ? (
                <div
                  style={{ width: `${(bookmarks / total) * 100}%` }}
                  className="h-full bg-foreground/22 transition-all duration-300 first:rounded-l-full last:rounded-r-full"
                />
              ) : null}
            </>
          ) : null}
        </div>

        {/* 항목별 상세 */}
        <ul className="mt-4 space-y-2.5">
          {rows.map((row) => {
            const Icon = row.icon;
            return (
              <li key={row.key} className="flex items-center justify-between gap-2 text-sm">
                <div className="flex items-center gap-2 text-foreground/85">
                  <span className={`size-2 shrink-0 rounded-full ${row.dotClass}`} aria-hidden="true" />
                  <Icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span className="text-[13px] font-medium">{row.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs tabular-nums text-muted-foreground">{row.share}%</span>
                  <span className="min-w-[2.25rem] text-right text-[13px] font-semibold tabular-nums text-foreground">
                    {row.summary.current.toLocaleString('ko-KR')}
                  </span>
                  <DeltaBadge summary={row.summary} compact />
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <p className="mt-4 border-t border-border/50 pt-3 text-xs leading-relaxed text-muted-foreground">
        {insight}
      </p>
    </section>
  );
}
