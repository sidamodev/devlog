'use client';

import { Badge } from '@/components/ui/badge';
import { Kbd } from '@/components/ui/kbd';
import { useSearchPosts } from '@/features/posts/client/use-search-posts';
import type { PostSearchResponse } from '@/features/posts/shared/post.types';
import PostListItem from '@/features/posts/ui/post-list-item';
import useIntersectionObserver from '@/hooks/useIntersectionObserver';
import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LuLoader, LuSearch } from 'react-icons/lu';

const DEBOUNCE_MS = 300;
const MAX_QUERY_LENGTH = 100;

type SearchViewProps = {
  initialQuery: string;
  initialPage?: PostSearchResponse;
};

const syncSearchUrl = (query: string) => {
  const trimmed = query.trim();
  const target = trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search';
  window.history.replaceState(null, '', target);
};

export function SearchView({ initialQuery, initialPage }: SearchViewProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [inputValue, setInputValue] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery.trim());

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = inputValue.trim();
      if (next === activeQuery) return;
      setActiveQuery(next);
      syncSearchUrl(next);
    }, DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [inputValue, activeQuery]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const { data, isLoading, isError, hasNextPage, fetchNextPage, isFetchingNextPage } = useSearchPosts({
    query: activeQuery,
    initialPage,
  });

  const sentinelRef = useIntersectionObserver<HTMLLIElement>(() => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  });

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = inputValue.trim();
    setActiveQuery(next);
    syncSearchUrl(next);
  };

  const handleClear = () => {
    setInputValue('');
    setActiveQuery('');
    syncSearchUrl('');
    inputRef.current?.focus();
  };

  const posts = data?.pages.flatMap((page) => page.data) ?? [];
  const searchMode = data?.pages[0]?.mode;

  return (
    <section aria-label="게시글 검색" className="w-full sm:max-w-3xl">
      <div className="sticky top-16 z-10 -mx-4 -mt-4 mb-4 px-4 pt-4 pb-3 backdrop-blur-xl">
        <form onSubmit={handleSubmit} role="search">
          <label htmlFor="post-search-input" className="sr-only">
            게시글 검색
          </label>
          <div className="relative flex items-center rounded-2xl border border-border/70 bg-card px-4 py-3 shadow-xs transition-colors focus-within:border-foreground/40">
            <LuSearch className="mr-3 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <input
              ref={inputRef}
              id="post-search-input"
              type="search"
              value={inputValue}
              maxLength={MAX_QUERY_LENGTH}
              onChange={(event) => setInputValue(event.target.value)}
              placeholder="제목, 본문 내용이나 주제를 검색해보세요..."
              autoComplete="off"
              className="w-full bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
            />
            {inputValue ? (
              <button
                type="button"
                onClick={handleClear}
                aria-label="검색어 지우기"
                className="ml-2 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            ) : (
              <Kbd className="ml-2 hidden sm:inline-flex">/</Kbd>
            )}
          </div>
        </form>
      </div>

      {!activeQuery ? (
        <div className="flex min-h-56 flex-col items-center justify-center rounded-3xl border bg-card p-8 text-center sm:border-0 sm:bg-transparent">
          <LuSearch className="mb-3 size-8 text-muted-foreground/50" aria-hidden="true" />
          <p className="text-sm font-medium text-foreground">찾고 싶은 키워드나 주제를 입력해보세요.</p>
          <p className="mt-1 text-xs text-muted-foreground">제목, 설명, 본문 전체를 대상으로 검색합니다.</p>
        </div>
      ) : isLoading ? (
        <div className="flex min-h-56 items-center justify-center rounded-3xl border bg-card p-8 sm:border-0 sm:bg-transparent">
          <LuLoader className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : isError ? (
        <div className="flex min-h-56 items-center justify-center rounded-3xl border bg-card p-8 text-center sm:border-0 sm:bg-transparent">
          <p className="text-sm text-muted-foreground">검색 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.</p>
        </div>
      ) : posts.length === 0 ? (
        <div className="flex min-h-56 flex-col items-center justify-center rounded-3xl border bg-card p-8 text-center sm:border-0 sm:bg-transparent">
          <p className="text-sm font-medium text-foreground">
            &ldquo;{activeQuery}&rdquo;에 대한 검색 결과가 없습니다.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">다른 키워드나 더 짧은 표현으로 다시 검색해보세요.</p>
        </div>
      ) : (
        <>
          <div className="mb-2 flex items-center justify-between px-2 sm:px-6">
            <p className="text-xs text-muted-foreground">
              &ldquo;{activeQuery}&rdquo; 검색 결과{' '}
              <span className="font-medium text-foreground tabular-nums">{posts.length}</span>건{hasNextPage ? '+' : ''}
            </p>
            {searchMode === 'hybrid' ? (
              <Badge variant="secondary" className="text-[11px] font-normal">
                의미 + 키워드
              </Badge>
            ) : null}
          </div>

          <ul className="flex flex-col rounded-3xl border bg-card p-4 sm:border-0 sm:bg-transparent sm:p-6 divide-y divide-border/40">
            {posts.map((post) => (
              <li key={post.id} className="py-4">
                <PostListItem post={post} />
              </li>
            ))}
            <li ref={sentinelRef} className="flex min-h-5 items-center justify-center py-4">
              {hasNextPage ? <LuLoader className="size-5 animate-spin text-muted-foreground" /> : null}
            </li>
          </ul>
        </>
      )}
    </section>
  );
}
