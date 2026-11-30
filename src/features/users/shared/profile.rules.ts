import { sanitizeMediaUrl } from '@/lib/safe-url';

export const PROFILE_NAME_MAX_LENGTH = 30;
export const PROFILE_BIO_MAX_LENGTH = 160;
export const PROFILE_URL_MAX_LENGTH = 200;
export const PROFILE_IMAGE_URL_MAX_LENGTH = 2048;

const GITHUB_HANDLE_PATTERN = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/;
const HAS_SCHEME_PATTERN = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;
const HTTP_SCHEME_PATTERN = /^https?:\/\//i;

export const PROFILE_MESSAGES = {
  authRequired: '로그인 후 프로필을 수정할 수 있습니다.',
  nameRequired: '이름을 입력해주세요.',
  nameTooLong: `이름은 ${PROFILE_NAME_MAX_LENGTH}자 이하로 입력해주세요.`,
  bioTooLong: `자기소개는 ${PROFILE_BIO_MAX_LENGTH}자 이하로 입력해주세요.`,
  invalidImageUrl: '올바른 이미지 URL 형식이 아닙니다.',
  invalidGithubUrl: '올바른 GitHub 주소 또는 아이디를 입력해주세요.',
  invalidWebsiteUrl: '올바른 웹사이트 주소를 입력해주세요.',
  updateSuccess: '프로필이 저장되었습니다.',
  updateFailed: '프로필 저장 중 오류가 발생했습니다.',
  deleteAuthRequired: '로그인 후 회원 탈퇴를 진행할 수 있습니다.',
  deleteConfirmMismatch: '입력한 아이디가 일치하지 않습니다.',
  deleteSuccess: '회원 탈퇴가 완료되었습니다.',
  deleteFailed: '회원 탈퇴 처리 중 오류가 발생했습니다.',
} as const;

const stripControlChars = (value: string) => value.replace(/[\u0000-\u001F\u007F]/g, '').trim();

export const normalizeGithubUrl = (raw: string | null | undefined): { ok: true; value: string | null } | { ok: false } => {
  const cleaned = stripControlChars(raw ?? '');
  if (!cleaned) {
    return { ok: true, value: null };
  }

  if (cleaned.length > PROFILE_URL_MAX_LENGTH) {
    return { ok: false };
  }

  const withoutAt = cleaned.startsWith('@') ? cleaned.slice(1) : cleaned;
  if (GITHUB_HANDLE_PATTERN.test(withoutAt)) {
    return { ok: true, value: `https://github.com/${withoutAt}` };
  }

  if (HAS_SCHEME_PATTERN.test(cleaned) && !HTTP_SCHEME_PATTERN.test(cleaned)) {
    return { ok: false };
  }

  const candidate = HTTP_SCHEME_PATTERN.test(cleaned) ? cleaned : `https://${cleaned}`;
  try {
    const parsed = new URL(candidate);
    const hostname = parsed.hostname.toLowerCase();
    if (hostname !== 'github.com' && hostname !== 'www.github.com') {
      return { ok: false };
    }

    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments.length === 0 || !GITHUB_HANDLE_PATTERN.test(segments[0])) {
      return { ok: false };
    }

    const normalized = `https://github.com/${segments.join('/')}`;
    if (normalized.length > PROFILE_URL_MAX_LENGTH) {
      return { ok: false };
    }

    return { ok: true, value: normalized };
  } catch {
    return { ok: false };
  }
};

export const normalizeWebsiteUrl = (
  raw: string | null | undefined,
): { ok: true; value: string | null } | { ok: false } => {
  const cleaned = stripControlChars(raw ?? '');
  if (!cleaned) {
    return { ok: true, value: null };
  }

  if (cleaned.length > PROFILE_URL_MAX_LENGTH || /\s/.test(cleaned)) {
    return { ok: false };
  }

  if (HAS_SCHEME_PATTERN.test(cleaned) && !HTTP_SCHEME_PATTERN.test(cleaned)) {
    return { ok: false };
  }

  const candidate = HTTP_SCHEME_PATTERN.test(cleaned) ? cleaned : `https://${cleaned}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false };
    }

    const hostname = parsed.hostname;
    if (!hostname.includes('.') || hostname.startsWith('.') || hostname.endsWith('.')) {
      return { ok: false };
    }

    const normalized =
      parsed.pathname === '/' && !parsed.search && !parsed.hash
        ? parsed.origin
        : !parsed.search && !parsed.hash
          ? parsed.toString().replace(/\/+$/, '')
          : parsed.toString();

    if (normalized.length > PROFILE_URL_MAX_LENGTH) {
      return { ok: false };
    }

    return { ok: true, value: normalized };
  } catch {
    return { ok: false };
  }
};

export const formatGithubDisplayLabel = (url: string): string => {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/^\/+|\/+$/g, '');
    return path || 'github.com';
  } catch {
    return url.replace(/^https?:\/\/(www\.)?github\.com\/?/i, '').replace(/\/+$/, '') || 'github.com';
  }
};

export const formatWebsiteDisplayLabel = (url: string): string => {
  return url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '');
};

export type ValidateProfileUpdateResult =
  | {
      ok: true;
      data: {
        name: string;
        bio: string | null;
        githubUrl: string | null;
        websiteUrl: string | null;
        image?: string | null;
      };
    }
  | {
      ok: false;
      message: string;
    };

export const validateProfileUpdateInput = (input: {
  name: string;
  bio?: string | null;
  githubUrl?: string | null;
  websiteUrl?: string | null;
  image?: string | null;
}): ValidateProfileUpdateResult => {
  const normalizedName = input.name.replace(/\r?\n/g, ' ').trim();
  if (!normalizedName) {
    return { ok: false, message: PROFILE_MESSAGES.nameRequired };
  }
  if (normalizedName.length > PROFILE_NAME_MAX_LENGTH) {
    return { ok: false, message: PROFILE_MESSAGES.nameTooLong };
  }

  const rawBio = (input.bio ?? '').replace(/\r\n?/g, '\n').trim();
  if (rawBio.length > PROFILE_BIO_MAX_LENGTH) {
    return { ok: false, message: PROFILE_MESSAGES.bioTooLong };
  }
  const normalizedBio = rawBio.length > 0 ? rawBio : null;

  const githubResult = normalizeGithubUrl(input.githubUrl);
  if (!githubResult.ok) {
    return { ok: false, message: PROFILE_MESSAGES.invalidGithubUrl };
  }

  const websiteResult = normalizeWebsiteUrl(input.websiteUrl);
  if (!websiteResult.ok) {
    return { ok: false, message: PROFILE_MESSAGES.invalidWebsiteUrl };
  }

  let normalizedImage: string | null | undefined = undefined;
  if (input.image !== undefined) {
    if (input.image === null || input.image.trim() === '') {
      normalizedImage = null;
    } else {
      if (input.image.trim().length > PROFILE_IMAGE_URL_MAX_LENGTH) {
        return { ok: false, message: PROFILE_MESSAGES.invalidImageUrl };
      }
      const safeUrl = sanitizeMediaUrl(input.image);
      if (!safeUrl) {
        return { ok: false, message: PROFILE_MESSAGES.invalidImageUrl };
      }
      normalizedImage = safeUrl;
    }
  }

  return {
    ok: true,
    data: {
      name: normalizedName,
      bio: normalizedBio,
      githubUrl: githubResult.value,
      websiteUrl: websiteResult.value,
      ...(normalizedImage !== undefined ? { image: normalizedImage } : {}),
    },
  };
};
