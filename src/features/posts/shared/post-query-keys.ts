export type ProfileTab = 'posts' | 'liked' | 'bookmarks';

export const postKeys = {
  all: ['posts'] as const,
  lists: () => [...postKeys.all, 'list'] as const,
  list: (filter: string) => [...postKeys.lists(), { filter }] as const,
  profileTab: (username: string, tab: ProfileTab) => [...postKeys.lists(), 'profile', username, tab] as const,
  search: (query: string) => [...postKeys.all, 'search', query] as const,
  details: () => [...postKeys.all, 'detail'] as const,
  detail: (id: number) => [...postKeys.details(), id] as const,
};
