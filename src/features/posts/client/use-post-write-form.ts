'use client';

import type { Block } from '@blocknote/core';
import { createPostAction } from '@/features/posts/server/actions';
import {
  CREATE_POST_MESSAGES,
  TAG_MAX_COUNT,
  type CreatePostFieldErrors,
} from '@/features/posts/shared/create-post.rules';
import { validateCreatePostInput } from '@/features/posts/shared/create-post.schema';
import { postKeys } from '@/features/posts/shared/post-query-keys';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useMemo, useReducer, useRef, type KeyboardEvent } from 'react';
import { toast } from 'sonner';

type FormValues = {
  title: string;
  description: string;
  tags: string[];
  tagInput: string;
};

type FormState = {
  isSubmitting: boolean;
  values: FormValues;
  fieldErrors: CreatePostFieldErrors;
};

type Action =
  | { type: 'TITLE_CHANGED'; title: string }
  | { type: 'DESCRIPTION_CHANGED'; description: string }
  | { type: 'TAG_INPUT_CHANGED'; tagInput: string }
  | { type: 'TAGS_INPUT_PARSED'; tagInput: string; tagsToAdd: string[] }
  | { type: 'TAG_REMOVED'; tag: string }
  | { type: 'TAG_LAST_REMOVED' }
  | { type: 'SET_ERRORS'; errors: CreatePostFieldErrors }
  | { type: 'SUBMIT_STARTED' }
  | { type: 'SUBMIT_ENDED' }
  | { type: 'SUBMIT_SUCCEEDED' };

type UsePostWriteFormOptions = {
  initialDescription?: string;
  isGeneratedDescription?: boolean;
};

const resolveInitialDescription = ({ initialDescription, isGeneratedDescription }: UsePostWriteFormOptions): string => {
  if (isGeneratedDescription !== false) return '';
  return (initialDescription ?? '').trim();
};

const createInitialState = (options: UsePostWriteFormOptions): FormState => ({
  isSubmitting: false,
  values: {
    title: '',
    description: resolveInitialDescription(options),
    tags: [],
    tagInput: '',
  },
  fieldErrors: {},
});

const postSuccessMessage = '게시글이 등록되었습니다.';

const appendUniqueTags = (currentTags: string[], tagsToAdd: string[]): string[] => {
  if (tagsToAdd.length === 0) return currentTags;

  const seen = new Set(currentTags);
  const appended = [...currentTags];

  for (const tag of tagsToAdd) {
    if (appended.length >= TAG_MAX_COUNT) break;
    const trimmed = tag.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    appended.push(trimmed);
  }

  return appended;
};

const getTagsWithPendingInput = (values: FormValues): string[] => {
  const pending = values.tagInput.trim();
  if (!pending) return values.tags;
  return appendUniqueTags(values.tags, [pending]);
};

const toErrorToastMessage = (fieldErrors: CreatePostFieldErrors): string => {
  const preferredOrder: (keyof CreatePostFieldErrors)[] = ['title', 'description', 'body', 'tags'];

  for (const key of preferredOrder) {
    const firstMessage = fieldErrors[key]?.[0];
    if (firstMessage) return firstMessage;
  }

  for (const messages of Object.values(fieldErrors)) {
    const firstMessage = messages?.[0];
    if (firstMessage) return firstMessage;
  }

  return CREATE_POST_MESSAGES.invalidInput;
};

const clearFieldError = (
  fieldErrors: CreatePostFieldErrors,
  field: keyof CreatePostFieldErrors,
): CreatePostFieldErrors => {
  if (!fieldErrors[field]) return fieldErrors;
  const next = { ...fieldErrors };
  delete next[field];
  return next;
};

const reducer = (state: FormState, action: Action): FormState => {
  switch (action.type) {
    case 'TITLE_CHANGED':
      return {
        ...state,
        values: { ...state.values, title: action.title },
        fieldErrors: clearFieldError(state.fieldErrors, 'title'),
      };
    case 'DESCRIPTION_CHANGED':
      return {
        ...state,
        values: { ...state.values, description: action.description },
        fieldErrors: clearFieldError(state.fieldErrors, 'description'),
      };
    case 'TAG_INPUT_CHANGED':
      return {
        ...state,
        values: { ...state.values, tagInput: action.tagInput },
        fieldErrors: clearFieldError(state.fieldErrors, 'tags'),
      };
    case 'TAGS_INPUT_PARSED':
      return {
        ...state,
        values: {
          ...state.values,
          tagInput: action.tagInput,
          tags: appendUniqueTags(state.values.tags, action.tagsToAdd),
        },
        fieldErrors: clearFieldError(state.fieldErrors, 'tags'),
      };
    case 'TAG_REMOVED':
      return {
        ...state,
        values: {
          ...state.values,
          tags: state.values.tags.filter((tag) => tag !== action.tag),
        },
        fieldErrors: clearFieldError(state.fieldErrors, 'tags'),
      };
    case 'TAG_LAST_REMOVED':
      return {
        ...state,
        values: {
          ...state.values,
          tags: state.values.tags.slice(0, -1),
        },
        fieldErrors: clearFieldError(state.fieldErrors, 'tags'),
      };
    case 'SET_ERRORS':
      return {
        ...state,
        fieldErrors: action.errors,
      };
    case 'SUBMIT_STARTED':
      return {
        ...state,
        isSubmitting: true,
      };
    case 'SUBMIT_ENDED':
      return {
        ...state,
        isSubmitting: false,
      };
    case 'SUBMIT_SUCCEEDED':
      return {
        ...state,
        isSubmitting: true,
      };
    default:
      return state;
  }
};

export const usePostWriteForm = (options: UsePostWriteFormOptions = {}) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [state, dispatch] = useReducer(reducer, options, createInitialState);
  const bodyRef = useRef<Block[]>([]);

  const titleLength = useMemo(() => state.values.title.trim().length, [state.values.title]);
  const isTagLimitReached = state.values.tags.length >= TAG_MAX_COUNT;

  const onTitleChange = (title: string) => {
    dispatch({ type: 'TITLE_CHANGED', title });
  };

  const onDescriptionChange = (description: string) => {
    dispatch({ type: 'DESCRIPTION_CHANGED', description });
  };

  const onTagInputChange = (tagInput: string) => {
    if (isTagLimitReached && !state.values.tagInput) return;

    const includesDelimiter = /[,\s]/.test(tagInput);
    if (!includesDelimiter) {
      dispatch({ type: 'TAG_INPUT_CHANGED', tagInput });
      return;
    }

    const endsWithDelimiter = /[,\s]$/.test(tagInput);
    const pieces = tagInput
      .split(/[,\s]+/)
      .map((piece) => piece.trim())
      .filter((piece) => piece.length > 0);
    const tagsToAdd = endsWithDelimiter ? pieces : pieces.slice(0, -1);
    const nextInput = endsWithDelimiter ? '' : (pieces.at(-1) ?? '');

    dispatch({
      type: 'TAGS_INPUT_PARSED',
      tagInput: nextInput,
      tagsToAdd,
    });
  };

  const onTagInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;

    if (event.key === ',' || event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (isTagLimitReached) return;
      const trimmed = state.values.tagInput.trim();
      if (!trimmed) return;

      dispatch({
        type: 'TAGS_INPUT_PARSED',
        tagInput: '',
        tagsToAdd: [trimmed],
      });
      return;
    }

    if (event.key === 'Backspace' && !state.values.tagInput && state.values.tags.length > 0) {
      dispatch({ type: 'TAG_LAST_REMOVED' });
    }
  };

  const onTagInputBlur = () => {
    if (isTagLimitReached) return;
    const trimmed = state.values.tagInput.trim();
    if (!trimmed) return;

    dispatch({
      type: 'TAGS_INPUT_PARSED',
      tagInput: '',
      tagsToAdd: [trimmed],
    });
  };

  const onTagRemove = (tag: string) => {
    dispatch({ type: 'TAG_REMOVED', tag });
  };

  const onBodyChange = useCallback((body: Block[]) => {
    bodyRef.current = body;
  }, []);

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (state.isSubmitting) return;

    const validated = validateCreatePostInput({
      title: state.values.title,
      body: bodyRef.current,
      description: state.values.description,
      tags: getTagsWithPendingInput(state.values),
    });

    if (!validated.success) {
      dispatch({ type: 'SET_ERRORS', errors: validated.fieldErrors });
      toast.error(toErrorToastMessage(validated.fieldErrors));
      return;
    }

    dispatch({ type: 'SET_ERRORS', errors: {} });

    try {
      dispatch({ type: 'SUBMIT_STARTED' });
      const result = await createPostAction({
        title: validated.data.title,
        body: validated.data.body,
        description: validated.data.description,
        tags: validated.data.tags,
      });

      if (!result.ok) {
        if (result.error.code === 'USERNAME_REQUIRED') {
          toast.error(result.error.message);
          router.push('/onboarding/username');
          dispatch({ type: 'SUBMIT_ENDED' });
          return;
        }

        const errorFieldMap = result.error.fieldErrors ?? {};
        dispatch({ type: 'SET_ERRORS', errors: errorFieldMap });

        if (Object.keys(errorFieldMap).length > 0) {
          toast.error(toErrorToastMessage(errorFieldMap));
        } else {
          toast.error(result.error.message);
        }
        dispatch({ type: 'SUBMIT_ENDED' });
        return;
      }

      dispatch({ type: 'SUBMIT_SUCCEEDED' });
      await queryClient.invalidateQueries({ queryKey: postKeys.lists() });
      toast.success(postSuccessMessage);
      router.push(`/@${result.post.author.username}/${result.post.slug}`);
    } catch {
      toast.error(CREATE_POST_MESSAGES.internalError);
      dispatch({ type: 'SUBMIT_ENDED' });
    }
  };

  return {
    isSubmitting: state.isSubmitting,
    title: state.values.title,
    description: state.values.description,
    tags: state.values.tags,
    isTagLimitReached,
    tagInput: state.values.tagInput,
    fieldErrors: state.fieldErrors,
    titleLength,
    onTitleChange,
    onDescriptionChange,
    onTagInputChange,
    onTagInputKeyDown,
    onTagInputBlur,
    onTagRemove,
    onBodyChange,
    handleSubmit,
  };
};
