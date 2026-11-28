import type { Block } from '@blocknote/core';
import {
  BODY_MAX_BLOCKS,
  BODY_MAX_BYTES,
  BODY_MAX_DEPTH,
  CREATE_POST_MESSAGES,
  DESCRIPTION_MAX_LENGTH,
  TAG_MAX_COUNT,
  TAG_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  type CreatePostFieldErrors,
} from '@/features/posts/shared/create-post.rules';
import { collectTextFromBlocks } from '@/features/posts/shared/post-content.utils';
import { sanitizeLinkUrl, sanitizeMediaUrl } from '@/lib/safe-url';
import { z } from 'zod';

const MEDIA_BLOCK_TYPES = new Set(['image', 'audio', 'video', 'file']);
const textEncoder = new TextEncoder();

const titleSchema = z
  .string()
  .trim()
  .min(1, { error: CREATE_POST_MESSAGES.titleRequired })
  .max(TITLE_MAX_LENGTH, { error: CREATE_POST_MESSAGES.titleTooLong });

const bodySchema = z.array(z.looseObject({}));

const descriptionSchema = z
  .string()
  .trim()
  .max(DESCRIPTION_MAX_LENGTH, { error: CREATE_POST_MESSAGES.descriptionTooLong })
  .transform((value) => (value.length > 0 ? value : undefined));

type BodySafetyError = 'TOO_LARGE' | 'UNSAFE_URL' | null;

const validateInlineContentUrls = (content: unknown, depth: number): BodySafetyError => {
  if (depth > BODY_MAX_DEPTH) return 'TOO_LARGE';
  if (!Array.isArray(content)) return null;

  for (const item of content) {
    if (!item || typeof item !== 'object') continue;
    const record = item as { type?: unknown; href?: unknown; content?: unknown };

    if (record.type === 'link') {
      if (!sanitizeLinkUrl(record.href)) {
        return 'UNSAFE_URL';
      }
      const nestedError = validateInlineContentUrls(record.content, depth + 1);
      if (nestedError) return nestedError;
    }
  }

  return null;
};

const validateBlocksSafety = (blocks: unknown[]): BodySafetyError => {
  try {
    if (textEncoder.encode(JSON.stringify(blocks)).byteLength > BODY_MAX_BYTES) {
      return 'TOO_LARGE';
    }
  } catch {
    return 'TOO_LARGE';
  }

  let totalBlocks = 0;

  const visit = (nodes: unknown[], depth: number): BodySafetyError => {
    if (depth > BODY_MAX_DEPTH) return 'TOO_LARGE';

    for (const node of nodes) {
      totalBlocks += 1;
      if (totalBlocks > BODY_MAX_BLOCKS) return 'TOO_LARGE';
      if (!node || typeof node !== 'object') continue;

      const block = node as {
        type?: unknown;
        props?: Record<string, unknown>;
        content?: unknown;
        children?: unknown;
      };

      if (typeof block.type === 'string' && MEDIA_BLOCK_TYPES.has(block.type)) {
        const url = block.props?.url;
        if (typeof url === 'string' && url.trim().length > 0 && !sanitizeMediaUrl(url)) {
          return 'UNSAFE_URL';
        }
      }

      if (Array.isArray(block.content)) {
        const inlineError = validateInlineContentUrls(block.content, depth);
        if (inlineError) return inlineError;
      } else if (block.content && typeof block.content === 'object' && 'rows' in block.content) {
        const rows = (block.content as { rows?: unknown }).rows;
        if (Array.isArray(rows)) {
          for (const row of rows) {
            const cells = (row as { cells?: unknown })?.cells;
            if (!Array.isArray(cells)) continue;
            for (const cell of cells) {
              const cellContent = Array.isArray(cell) ? cell : (cell as { content?: unknown })?.content;
              const inlineError = validateInlineContentUrls(cellContent, depth);
              if (inlineError) return inlineError;
            }
          }
        }
      }

      if (Array.isArray(block.children) && block.children.length > 0) {
        const childError = visit(block.children, depth + 1);
        if (childError) return childError;
      }
    }

    return null;
  };

  return visit(blocks, 1);
};

const tagsSchema = z.preprocess(
  (value) => {
    if (!Array.isArray(value)) return [];

    const normalized = value
      .filter((tag): tag is string => typeof tag === 'string')
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0);

    return Array.from(new Set(normalized));
  },
  z.array(z.string()).superRefine((tags, ctx) => {
    if (tags.length > TAG_MAX_COUNT) {
      ctx.addIssue({
        code: 'custom',
        message: CREATE_POST_MESSAGES.tagsTooMany,
      });
    }

    if (tags.some((tag) => tag.length > TAG_MAX_LENGTH)) {
      ctx.addIssue({
        code: 'custom',
        message: CREATE_POST_MESSAGES.tagsTooLong,
      });
    }
  }),
);

const createPostEnvelopeSchema = z.preprocess(
  (value) => (value && typeof value === 'object' ? value : {}),
  z.object({
    title: z.unknown().optional(),
    body: z.unknown().optional(),
    description: z.unknown().optional(),
    tags: z.unknown().optional(),
  }),
);

const addFieldError = (fieldErrors: CreatePostFieldErrors, field: keyof CreatePostFieldErrors, message: string) => {
  const messages = fieldErrors[field] ?? [];
  if (!messages.includes(message)) {
    fieldErrors[field] = [...messages, message];
  }
};

const addZodIssuesToFieldErrors = (
  fieldErrors: CreatePostFieldErrors,
  field: keyof CreatePostFieldErrors,
  issues: z.ZodIssue[],
) => {
  for (const issue of issues) {
    if (issue.message) {
      addFieldError(fieldErrors, field, issue.message);
    }
  }
};

export type ValidatedCreatePostInput = {
  title: string;
  body: Block[];
  description?: string;
  tags: string[];
};

export type ValidateCreatePostInputResult =
  | {
      success: true;
      data: ValidatedCreatePostInput;
    }
  | {
      success: false;
      fieldErrors: CreatePostFieldErrors;
    };

export const validateCreatePostInput = (input: unknown): ValidateCreatePostInputResult => {
  const envelope = createPostEnvelopeSchema.parse(input);
  const fieldErrors: CreatePostFieldErrors = {};

  let title = '';
  let body: Block[] = [];
  let description: string | undefined;
  let tags: string[] = [];

  const titleResult = titleSchema.safeParse(envelope.title);
  if (titleResult.success) {
    title = titleResult.data;
  } else {
    addZodIssuesToFieldErrors(fieldErrors, 'title', titleResult.error.issues);
  }

  const bodyResult = bodySchema.safeParse(envelope.body);
  if (bodyResult.success) {
    const safetyError = validateBlocksSafety(bodyResult.data);
    if (safetyError === 'TOO_LARGE') {
      addFieldError(fieldErrors, 'body', CREATE_POST_MESSAGES.bodyTooLarge);
    } else if (safetyError === 'UNSAFE_URL') {
      addFieldError(fieldErrors, 'body', CREATE_POST_MESSAGES.bodyUnsafeUrl);
    } else {
      body = bodyResult.data as Block[];
      if (!collectTextFromBlocks(body)) {
        addFieldError(fieldErrors, 'body', CREATE_POST_MESSAGES.bodyRequired);
      }
    }
  } else {
    addFieldError(fieldErrors, 'body', CREATE_POST_MESSAGES.bodyInvalidFormat);
  }

  if (envelope.description !== undefined) {
    const descriptionResult = descriptionSchema.safeParse(envelope.description);
    if (descriptionResult.success) {
      description = descriptionResult.data;
    } else {
      addZodIssuesToFieldErrors(fieldErrors, 'description', descriptionResult.error.issues);
    }
  }

  const tagsResult = tagsSchema.safeParse(envelope.tags);
  if (tagsResult.success) {
    tags = tagsResult.data;
  } else {
    addZodIssuesToFieldErrors(fieldErrors, 'tags', tagsResult.error.issues);
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      success: false,
      fieldErrors,
    };
  }

  return {
    success: true,
    data: {
      title,
      body,
      description,
      tags,
    },
  };
};
