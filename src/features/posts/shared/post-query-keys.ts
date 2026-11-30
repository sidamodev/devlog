export type ProfileTab = 'posts' | 'bookmarks';

export const postKeys = {
  all: ['posts'] as const,
  lists: () => [...postKeys.all, 'list'] as const,
  list: (filter: string) => [...postKeys.lists(), { filter }] as const,
  profileTab: (username: string, tab: ProfileTab) => [...postKeys.lists(), 'profile', username, tab] as const,
  searches: () => [...postKeys.all, 'search'] as const,
  viewerReactions: () => [...postKeys.all, 'viewer-reactions'] as const,
  details: () => [...postKeys.all, 'detail'] as const,
  detail: (id: number) => [...postKeys.details(), id] as const,
  counts: (id: number) => [...postKeys.detail(id), 'counts'] as const,
};
