'use client';

import { RelativeTime } from '@/components/relative-time';
import { Kbd } from '@/components/ui/kbd';
import { useRecentSearches } from '@/features/posts/client/use-recent-searches';
import { useSearchPosts } from '@/features/posts/client/use-search-posts';
import type { PostSearchResponse, PostSummary } from '@/features/posts/shared/post.types';
import PostListItem from '@/features/posts/ui/post-list-item';
import useIntersectionObserver from '@/hooks/useIntersectionObserver';
import { X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AiOutlineLike } from 'react-icons/ai';
import { LuClock, LuFlame, LuLoader, LuSearch, LuSparkles } from 'react-icons/lu';

const DEBOUNCE_MS = 300;
const MAX_QUERY_LENGTH = 100;
const FALLBACK_TOPICS = ['Next.js', 'React Query', 'Tailwind', '상태 관리', '성능 최적화', 'shadcn/ui'] as const;

type SearchViewProps = {
  initialPage?: PostSearchResponse;
  popularPosts: PostSummary[];
  suggestedTopics: string[];
};

const syncSearchUrl = (query: string) => {
  const trimmed = query.trim();
  const target = trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search';
  window.history.replaceState(null, '', target);
};

export function SearchView({ initialPage, popularPosts, suggestedTopics }: SearchViewProps) {
  const topics = suggestedTopics.length > 0 ? suggestedTopics : FALLBACK_TOPICS;
  const searchParams = useSearchParams();
  const urlQuery = (searchParams.get('q') ?? '').trim();

  const inputRef = useRef<HTMLInputElement>(null);
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  const [inputValue, setInputValue] = useState(urlQuery);
  const [activeQuery, setActiveQuery] = useState(urlQuery);
  const { recentSearches, addRecentSearch, removeRecentSearch, clearRecentSearches } = useRecentSearches();

  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setInputValue(urlQuery);
    setActiveQuery(urlQuery);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = inputValue.trim();
      if (next === activeQuery) return;
      setPrevUrlQuery(next);
      setActiveQuery(next);
      syncSearchUrl(next);
    }, DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [inputValue, activeQuery]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const target = event.target as HTMLElement | null;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
          return;
        }
        event.preventDefault();
        inputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const { posts, isLoading, isSearching, isError, hasNextPage, fetchNextPage, isFetchingNextPage } = useSearchPosts({
    query: activeQuery,
    initialPage,
  });

  const sentinelRef = useIntersectionObserver<HTMLLIElement>(() => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  });

  const applyImmediateSearch = (rawTerm: string) => {
    const next = rawTerm.trim();
    setPrevUrlQuery(next);
    setInputValue(next);
    setActiveQuery(next);
    syncSearchUrl(next);
    if (next) {
      addRecentSearch(next);
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    applyImmediateSearch(inputValue);
  };

  const handleClear = () => {
    setPrevUrlQuery('');
    setInputValue('');
    setActiveQuery('');
    syncSearchUrl('');
    inputRef.current?.focus();
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      if (inputValue) {
        event.preventDefault();
        setPrevUrlQuery('');
        setInputValue('');
        setActiveQuery('');
        syncSearchUrl('');
      } else {
        inputRef.current?.blur();
      }
    }
  };

  const showResultCount = Boolean(activeQuery && !isLoading && !isError && posts.length > 0);

  return (
    <section aria-label="게시글 검색" className="w-full sm:max-w-3xl">
      <div className="sticky top-16 z-10 -mx-4 -mt-4 mb-2 px-4 pt-4 pb-3 backdrop-blur-xl">
        <form onSubmit={handleSubmit} role="search">
          <label htmlFor="post-search-input" className="sr-only">
            게시글 검색
          </label>
          <div className="group relative flex items-center rounded-full border border-border/70 bg-background/90 px-4 py-2.5 shadow-xs ring-1 ring-transparent transition-all duration-200 focus-within:border-foreground/30 focus-within:bg-background focus-within:shadow-md focus-within:ring-foreground/10 dark:bg-card/90 dark:focus-within:bg-card">
            {isSearching ? (
              <LuLoader className="mr-3 size-4 shrink-0 animate-spin text-foreground" aria-hidden="true" />
            ) : (
              <LuSearch
                className="mr-3 size-4 shrink-0 text-muted-foreground transition-colors group-focus-within:text-foreground"
                aria-hidden="true"
              />
            )}
            <input
              ref={inputRef}
              id="post-search-input"
              type="search"
              value={inputValue}
              maxLength={MAX_QUERY_LENGTH}
              onChange={(event) => setInputValue(event.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder="제목, 본문 내용이나 주제를 검색해보세요..."
              autoComplete="off"
              className="w-full bg-transparent text-sm sm:text-[15px] text-foreground outline-none placeholder:text-muted-foreground/80 [&::-webkit-search-cancel-button]:hidden"
            />
            {inputValue ? (
              <button
                type="button"
                onClick={handleClear}
                aria-label="검색어 지우기"
                className="ml-2 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted/70 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : (
              <Kbd className="ml-2 hidden sm:inline-flex">/</Kbd>
            )}
          </div>
        </form>

        {showResultCount ? (
          <div className="mt-3 flex items-center justify-between px-2 sm:px-6">
            <p className="text-xs text-muted-foreground">
              &ldquo;{activeQuery}&rdquo; 검색 결과{' '}
              <span className="font-medium text-foreground tabular-nums">{posts.length}</span>건{hasNextPage ? '+' : ''}
            </p>
          </div>
        ) : null}
      </div>

      {!activeQuery ? (
        <div className="mt-2 flex flex-col gap-6">
          {recentSearches.length > 0 ? (
            <div className="rounded-3xl border bg-card p-5 sm:border-0 sm:bg-transparent sm:px-6 sm:py-2">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 text-xs font-semibold tracking-tight text-muted-foreground">
                  <LuClock className="size-3.5" aria-hidden="true" />
                  최근 검색어
                </h2>
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                >
                  전체 삭제
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((term) => (
                  <div
                    key={term}
                    className="inline-flex items-center rounded-full border border-border/70 bg-background/70 text-xs text-foreground transition-colors hover:border-foreground/30 dark:bg-card"
                  >
                    <button
                      type="button"
                      onClick={() => applyImmediateSearch(term)}
                      className="py-1.5 pl-3 pr-1.5 font-medium"
                    >
                      {term}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRecentSearch(term)}
                      aria-label={`${term} 삭제`}
                      className="mr-1 flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="rounded-3xl border bg-card p-5 sm:border-0 sm:bg-transparent sm:px-6 sm:py-2">
            <h2 className="mb-3 flex items-center gap-1.5 text-xs font-semibold tracking-tight text-muted-foreground">
              <LuSparkles className="size-3.5" aria-hidden="true" />
              추천 키워드
            </h2>
            <div className="flex flex-wrap gap-2">
              {topics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => applyImmediateSearch(topic)}
                  className="rounded-full border border-border/70 bg-background/70 px-3.5 py-1.5 text-xs font-medium text-foreground/85 transition-all hover:border-foreground/30 hover:bg-muted/70 hover:text-foreground active:scale-95 dark:bg-card"
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>

          {popularPosts.length > 0 ? (
            <div className="rounded-3xl border bg-card p-5 sm:border-0 sm:bg-transparent sm:px-6 sm:py-2">
              <h2 className="mb-3 flex items-center gap-1.5 text-xs font-semibold tracking-tight text-muted-foreground">
                <LuFlame className="size-3.5" aria-hidden="true" />
                인기 게시글
              </h2>
              <ol className="divide-y divide-border/40">
                {popularPosts.map((post, index) => (
                  <li key={post.id} className="py-3.5 first:pt-1 last:pb-1">
                    <Link
                      href={`/@${post.author.username}/${post.slug}`}
                      className="group flex items-start gap-3.5"
                    >
                      <span className="mt-0.5 w-6 shrink-0 font-mono text-sm font-semibold tabular-nums text-muted-foreground/50 transition-colors group-hover:text-foreground">
                        {String(index + 1).padStart(2, '0')}
                      </span>

                      <div className="min-w-0 flex-1">
                        <h3 className="line-clamp-1 text-sm font-semibold text-foreground transition-colors group-hover:underline sm:text-[15px]">
                          {post.title}
                        </h3>
                        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="truncate font-medium text-foreground/75">{post.author.name}</span>
                          <span>·</span>
                          <RelativeTime date={post.createdAt} />
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <AiOutlineLike className="size-3.5" aria-hidden="true" />
                            {post.likeCount}
                          </span>
                        </div>
                      </div>

                      {post.thumbnail ? (
                        <figure className="relative h-12 w-16 shrink-0 overflow-hidden rounded-md border border-border/50">
                          <Image
                            src={post.thumbnail}
                            alt={post.title}
                            fill
                            sizes="64px"
                            className="object-cover transition-opacity group-hover:opacity-80"
                          />
                        </figure>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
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
          <p className="mt-1 text-xs text-muted-foreground">아래 추천 키워드로 탐색해보세요.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {topics.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => applyImmediateSearch(topic)}
                className="rounded-full border border-border/70 bg-background/70 px-3 py-1 text-xs font-medium text-foreground/85 transition-colors hover:border-foreground/30 hover:bg-muted/70 hover:text-foreground dark:bg-card"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <ul className="flex flex-col rounded-3xl border bg-card p-4 sm:border-0 sm:bg-transparent sm:p-6 divide-y divide-border/40">
          {posts.map((post) => (
            <li
              key={post.id}
              className="py-4"
              onClick={() => {
                if (activeQuery) addRecentSearch(activeQuery);
              }}
            >
              <PostListItem post={post} />
            </li>
          ))}
          <li ref={sentinelRef} className="flex min-h-5 items-center justify-center py-4">
            {hasNextPage ? <LuLoader className="size-5 animate-spin text-muted-foreground" /> : null}
          </li>
        </ul>
      )}
    </section>
  );
}
