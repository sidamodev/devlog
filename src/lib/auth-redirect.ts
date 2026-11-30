export const ONBOARDING_USERNAME_PATH = '/onboarding/username';
export const PROFILE_REDIRECT_SENTINEL = 'profile';

const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/;

/**
 * 오픈 리다이렉트를 차단하고 안전한 내부 상대 경로 또는 프로필 센티넬만 반환합니다.
 * 유효하지 않은 값이면 null을 반환합니다.
 */
export const sanitizeRedirectPath = (raw: string | null | undefined): string | null => {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || CONTROL_CHAR_REGEX.test(trimmed)) return null;

  if (trimmed === PROFILE_REDIRECT_SENTINEL) {
    return PROFILE_REDIRECT_SENTINEL;
  }

  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return null;
  }

  if (
    trimmed === ONBOARDING_USERNAME_PATH ||
    trimmed.startsWith(`${ONBOARDING_USERNAME_PATH}?`) ||
    trimmed.startsWith(`${ONBOARDING_USERNAME_PATH}/`) ||
    trimmed.startsWith(`${ONBOARDING_USERNAME_PATH}#`)
  ) {
    return null;
  }

  return trimmed;
};

/**
 * OAuth 완료 후 온보딩 여부 확인 및 최종 목적지 라우팅을 수행하는 콜백 URL을 생성합니다.
 */
export const buildAuthCallbackUrl = (next?: string | null): string => {
  const safeNext = sanitizeRedirectPath(next);
  if (!safeNext) {
    return ONBOARDING_USERNAME_PATH;
  }
  return `${ONBOARDING_USERNAME_PATH}?next=${encodeURIComponent(safeNext)}`;
};

/**
 * username이 확정된 사용자의 최종 이동 경로를 계산합니다.
 */
export const resolvePostAuthDestination = (next: string | null | undefined, username: string): string => {
  const safeNext = sanitizeRedirectPath(next);
  if (!safeNext || safeNext === PROFILE_REDIRECT_SENTINEL) {
    return `/@${username}`;
  }
  return safeNext;
};
