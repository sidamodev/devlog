export const TITLE_MAX_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 140;
export const TAG_MAX_COUNT = 10;
export const TAG_MAX_LENGTH = 20;
export const BODY_MAX_BLOCKS = 500;
export const BODY_MAX_DEPTH = 10;
export const BODY_MAX_BYTES = 500_000;

export const POST_MESSAGES = {
  authRequired: '로그인 후 게시글을 작성할 수 있습니다.',
  usernameRequired: '게시글을 작성하려면 먼저 아이디를 설정해주세요.',
  invalidInput: '입력값을 확인해주세요.',
  internalError: '게시글 등록 중 오류가 발생했습니다.',
  updateAuthRequired: '로그인 후 게시글을 수정할 수 있습니다.',
  updateError: '게시글 수정 중 오류가 발생했습니다.',
  deleteAuthRequired: '로그인 후 게시글을 삭제할 수 있습니다.',
  deleteError: '게시글 삭제 중 오류가 발생했습니다.',
  likeAuthRequired: '로그인 후 좋아요를 누를 수 있습니다.',
  likeError: '좋아요 처리 중 오류가 발생했습니다.',
  bookmarkAuthRequired: '로그인 후 북마크할 수 있습니다.',
  bookmarkError: '북마크 처리 중 오류가 발생했습니다.',
  postNotFound: '게시글을 찾을 수 없습니다.',
  forbidden: '본인이 작성한 게시글만 수정하거나 삭제할 수 있습니다.',
  titleRequired: '제목은 필수 입력값입니다.',
  titleTooLong: `제목은 ${TITLE_MAX_LENGTH}자 이하로 입력해주세요.`,
  descriptionTooLong: `설명은 ${DESCRIPTION_MAX_LENGTH}자 이하로 입력해주세요.`,
  bodyInvalidFormat: '본문 형식이 올바르지 않습니다.',
  bodyRequired: '본문은 필수 입력값입니다.',
  bodyTooLarge: '본문 크기 또는 블록 수가 허용 한도를 초과했습니다.',
  bodyUnsafeUrl: '본문에 허용되지 않는 URL 형식이 포함되어 있습니다.',
  tagsTooMany: `태그는 최대 ${TAG_MAX_COUNT}개까지 입력할 수 있습니다.`,
  tagsTooLong: `태그는 ${TAG_MAX_LENGTH}자 이하로 입력해주세요.`,
} as const;

export type PostFieldErrors = {
  title?: string[];
  description?: string[];
  body?: string[];
  tags?: string[];
};
