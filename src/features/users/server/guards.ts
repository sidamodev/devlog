import 'server-only';

import { buildAuthCallbackUrl } from '@/lib/auth-redirect';
import { redirect } from 'next/navigation';
import { getCurrentUser } from './service';

export type AuthenticatedUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;
export type OnboardedUser = AuthenticatedUser & { username: string };

/**
 * 로그인된 사용자만 허용합니다. 비로그인 상태면 지정 경로로 리다이렉트합니다.
 */
export const requireUser = async (redirectTo = '/'): Promise<AuthenticatedUser> => {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    redirect(redirectTo);
  }
  return currentUser;
};

/**
 * 로그인 + username 온보딩이 완료된 사용자를 반환합니다.
 * - 비로그인 상태면 null을 반환해 호출부에서 로그인 안내 UI를 표시할 수 있게 합니다.
 * - 로그인은 되었지만 username이 미설정이면 원래 목적지(nextPath)를 보존해 온보딩 페이지로 리다이렉트합니다.
 */
export const getOnboardedUserOrRedirect = async (nextPath?: string): Promise<OnboardedUser | null> => {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return null;
  }

  if (!currentUser.username) {
    redirect(buildAuthCallbackUrl(nextPath));
  }

  return currentUser as OnboardedUser;
};
