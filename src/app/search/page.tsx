import { searchPosts } from '@/features/posts/server/search.service';
import { getPopularPosts, getPopularTags } from '@/features/posts/server/service';
import { SearchView } from '@/features/posts/ui/search-view';
import type { Metadata } from 'next';
import { Suspense } from 'react';

type SearchPageProps = {
  searchParams: Promise<{ q?: string }>;
};

export const generateMetadata = async ({ searchParams }: SearchPageProps): Promise<Metadata> => {
  const { q } = await searchParams;
  const query = q?.trim();

  if (!query) {
    return {
      title: '검색 | devlog',
      description: 'devlog의 게시글을 키워드와 의미 기반으로 검색하세요.',
    };
  }

  return {
    title: `"${query}" 검색 결과 | devlog`,
    description: `devlog에서 "${query}" 관련 게시글을 검색한 결과입니다.`,
  };
};

const SearchSkeleton = () => (
  <section aria-hidden="true" className="w-full sm:max-w-3xl">
    <div className="mb-6 h-11 w-full rounded-full border bg-muted/50 animate-pulse" />
  </section>
);

async function SearchContent({ searchParams }: SearchPageProps) {
  const { q } = await searchParams;
  const initialQuery = q?.trim() ?? '';

  const [popularPosts, popularTags, initialPage] = await Promise.all([
    getPopularPosts(5),
    getPopularTags(8),
    initialQuery ? searchPosts(initialQuery, 1, 'keyword') : Promise.resolve(undefined),
  ]);

  return (
    <SearchView
      key={initialQuery}
      initialPage={initialPage}
      popularPosts={popularPosts}
      suggestedTopics={popularTags}
    />
  );
}

const SearchPage = ({ searchParams }: SearchPageProps) => {
  return (
    <Suspense fallback={<SearchSkeleton />}>
      <SearchContent searchParams={searchParams} />
    </Suspense>
  );
};
export default SearchPage;
