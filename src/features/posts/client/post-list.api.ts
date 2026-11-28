import type { PostListResponse } from '@/features/posts/shared/post.types';
import { fetchJson } from '@/lib/http/api-client';

export const getPostList = async ({ pageParam }: { pageParam?: string }): Promise<PostListResponse> => {
  const qs = pageParam ? `?cursor=${encodeURIComponent(pageParam)}` : '';
  return fetchJson<PostListResponse>(`/api/posts${qs}`);
};
