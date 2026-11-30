import { COMMENT_MAX_LENGTH, COMMENT_MESSAGES } from '@/features/comments/shared/comment.rules';
import { z } from 'zod';

const commentContentSchema = z
  .string({ error: COMMENT_MESSAGES.contentRequired })
  .trim()
  .min(1, { error: COMMENT_MESSAGES.contentRequired })
  .max(COMMENT_MAX_LENGTH, { error: COMMENT_MESSAGES.contentTooLong });

export type ValidateCommentContentResult =
  | { success: true; content: string }
  | { success: false; message: string };

export const validateCommentContent = (content: unknown): ValidateCommentContentResult => {
  const parsed = commentContentSchema.safeParse(content);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? COMMENT_MESSAGES.contentRequired,
    };
  }

  return {
    success: true,
    content: parsed.data,
  };
};
