const SAFE_LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);
const SAFE_MEDIA_PROTOCOLS = new Set(['http:', 'https:']);

const stripControlChars = (value: string): string => value.replace(/[\u0000-\u001F\u007F]/g, '').trim();

const isSafeRelativePath = (value: string): boolean =>
  (value.startsWith('/') && !value.startsWith('//')) || value.startsWith('#') || value.startsWith('?');

/**
 * 링크(`a`, `Link`)에 안전하게 사용할 수 있는 URL인지 검증하고 정규화합니다.
 * `http:`, `https:`, `mailto:` 또는 안전한 상대 경로(`/`, `#`, `?`)만 허용합니다.
 */
export const sanitizeLinkUrl = (rawUrl: unknown): string | null => {
  if (typeof rawUrl !== 'string') return null;
  const cleaned = stripControlChars(rawUrl);
  if (!cleaned) return null;

  if (isSafeRelativePath(cleaned)) {
    return cleaned;
  }

  try {
    const parsed = new URL(cleaned);
    return SAFE_LINK_PROTOCOLS.has(parsed.protocol) ? cleaned : null;
  } catch {
    return null;
  }
};

/**
 * 미디어(`img`, `audio`, `video`, 첨부파일)에 안전하게 사용할 수 있는 URL인지 검증합니다.
 * `http:`, `https:` 또는 안전한 상대 경로(`/`)만 허용합니다.
 */
export const sanitizeMediaUrl = (rawUrl: unknown): string | null => {
  if (typeof rawUrl !== 'string') return null;
  const cleaned = stripControlChars(rawUrl);
  if (!cleaned) return null;

  if (cleaned.startsWith('/') && !cleaned.startsWith('//')) {
    return cleaned;
  }

  try {
    const parsed = new URL(cleaned);
    return SAFE_MEDIA_PROTOCOLS.has(parsed.protocol) ? cleaned : null;
  } catch {
    return null;
  }
};

export const isExternalUrl = (url: string): boolean => /^https?:\/\//i.test(url);

/**
 * URL 경로/쿼리 문자열을 안전하게 디코딩합니다.
 * 잘못된 퍼센트 인코딩이 포함되어 예외가 발생하면 원본 문자열을 그대로 반환합니다.
 */
export const safeDecodeURIComponent = (value: string): string => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};
