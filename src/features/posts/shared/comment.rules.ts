export const COMMENT_MAX_LENGTH = 1000;

export const COMMENT_MESSAGES = {
  authRequired: '로그인 후 댓글을 작성할 수 있습니다.',
  contentRequired: '댓글 내용을 입력해주세요.',
  contentTooLong: `댓글은 ${COMMENT_MAX_LENGTH}자 이하로 입력해주세요.`,
  postNotFound: '게시글을 찾을 수 없습니다.',
  parentNotFound: '답글을 달 댓글을 찾을 수 없습니다.',
  replyDepthExceeded: '대댓글에는 답글을 작성할 수 없습니다.',
  commentNotFound: '댓글을 찾을 수 없습니다.',
  forbidden: '본인이 작성한 댓글만 수정하거나 삭제할 수 있습니다.',
  alreadyDeleted: '이미 삭제된 댓글입니다.',
  createError: '댓글 등록 중 오류가 발생했습니다.',
  updateError: '댓글 수정 중 오류가 발생했습니다.',
  deleteError: '댓글 삭제 중 오류가 발생했습니다.',
} as const;
