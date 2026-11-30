'use client';

import type { Block } from '@blocknote/core';
import { createPostAction, updatePostAction } from '@/features/posts/server/actions';
import { collectTextFromBlocks, extractFirstImageUrl } from '@/features/posts/shared/post-content.utils';
import { POST_MESSAGES, TAG_MAX_COUNT, type PostFieldErrors } from '@/features/posts/shared/post.rules';
import { validatePostInput } from '@/features/posts/shared/post.schema';
import { postKeys } from '@/features/posts/shared/post-query-keys';
import { buildAuthCallbackUrl } from '@/lib/auth-redirect';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, useTransition, type KeyboardEvent } from 'react';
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
  fieldErrors: PostFieldErrors;
};

type Action =
  | { type: 'TITLE_CHANGED'; title: string }
  | { type: 'DESCRIPTION_CHANGED'; description: string }
  | { type: 'TAG_INPUT_CHANGED'; tagInput: string }
  | { type: 'TAGS_INPUT_PARSED'; tagInput: string; tagsToAdd: string[] }
  | { type: 'TAG_REMOVED'; tag: string }
  | { type: 'TAG_LAST_REMOVED' }
  | { type: 'SET_ERRORS'; errors: PostFieldErrors }
  | { type: 'SUBMIT_STARTED' }
  | { type: 'SUBMIT_ENDED' }
  | { type: 'RESET'; options: UsePostWriteFormOptions };

export type UsePostWriteFormOptions = {
  postId?: number;
  initialTitle?: string;
  initialDescription?: string;
  isGeneratedDescription?: boolean;
  initialTags?: string[];
  initialBody?: Block[];
};

const resolveInitialDescription = ({ initialDescription, isGeneratedDescription }: UsePostWriteFormOptions): string => {
  if (isGeneratedDescription !== false) return '';
  return (initialDescription ?? '').trim();
};

const createInitialState = (options: UsePostWriteFormOptions): FormState => ({
  isSubmitting: false,
  values: {
    title: options.initialTitle ?? '',
    description: resolveInitialDescription(options),
    tags: options.initialTags ?? [],
    tagInput: '',
  },
  fieldErrors: {},
});

const postCreateSuccessMessage = '게시글이 등록되었습니다.';
const postUpdateSuccessMessage = '게시글이 수정되었습니다.';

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

const toErrorToastMessage = (fieldErrors: PostFieldErrors): string => {
  const preferredOrder: (keyof PostFieldErrors)[] = ['title', 'description', 'body', 'tags'];

  for (const key of preferredOrder) {
    const firstMessage = fieldErrors[key]?.[0];
    if (firstMessage) return firstMessage;
  }

  for (const messages of Object.values(fieldErrors)) {
    const firstMessage = messages?.[0];
    if (firstMessage) return firstMessage;
  }

  return POST_MESSAGES.invalidInput;
};

const clearFieldError = (fieldErrors: PostFieldErrors, field: keyof PostFieldErrors): PostFieldErrors => {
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
    case 'RESET':
      return createInitialState(action.options);
    default:
      return state;
  }
};

export const usePostWriteForm = (options: UsePostWriteFormOptions = {}) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [state, dispatch] = useReducer(reducer, options, createInitialState);
  const [isNavigating, startTransition] = useTransition();
  const [hasBodyChanged, setHasBodyChanged] = useState(false);
  const [editorKey, setEditorKey] = useState(0);
  const bodyRef = useRef<Block[]>(options.initialBody ?? []);
  const shouldResetOnReentryRef = useRef(false);
  const isEditMode = typeof options.postId === 'number';
  const isSubmitting = state.isSubmitting || isNavigating;

  const initialTitle = options.initialTitle ?? '';
  const initialDescription = resolveInitialDescription(options);
  const initialTagsKey = (options.initialTags ?? []).join('\0');

  const resetFormForNewPost = useCallback(() => {
    bodyRef.current = [];
    setHasBodyChanged(false);
    setEditorKey((prev) => prev + 1);
    dispatch({ type: 'RESET', options: {} });
  }, []);

  const markResetOnLeave = useCallback(() => {
    shouldResetOnReentryRef.current = true;
  }, []);

  // Next.js 16 Client Router Cache / React <Activity>가 /write 인스턴스를 유지할 때
  // 발행 완료 또는 이탈 확인 후 재진입하면 이전 작성 내용이 남아있지 않도록 초기화
  useEffect(() => {
    if (!isEditMode && shouldResetOnReentryRef.current) {
      shouldResetOnReentryRef.current = false;
      resetFormForNewPost();
    }

    return () => {
      if (!isEditMode && shouldResetOnReentryRef.current) {
        shouldResetOnReentryRef.current = false;
        resetFormForNewPost();
      }
    };
  }, [isEditMode, resetFormForNewPost]);

  const isDirty = useMemo(() => {
    if (hasBodyChanged) return true;
    if (state.values.title !== initialTitle) return true;
    if (state.values.description !== initialDescription) return true;
    if (state.values.tagInput.trim().length > 0) return true;
    if (state.values.tags.join('\0') !== initialTagsKey) return true;
    return false;
  }, [
    hasBodyChanged,
    initialDescription,
    initialTagsKey,
    initialTitle,
    state.values.description,
    state.values.tagInput,
    state.values.tags,
    state.values.title,
  ]);

  useEffect(() => {
    if (!isDirty || isSubmitting) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (shouldResetOnReentryRef.current) return;
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, isSubmitting]);

  const titleLength = useMemo(() => state.values.title.trim().length, [state.values.title]);
  const isTagLimitReached = state.values.tags.length >= TAG_MAX_COUNT;

  const onTitleChange = (title: string) => {
    dispatch({ type: 'TITLE_CHANGED', title: title.replace(/\r?\n/g, ' ') });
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
    if (event.nativeEvent.isComposing) {
      if (event.key === 'Enter') {
        event.preventDefault();
      }
      return;
    }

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

  const onBodyChange = useCallback(
    (body: Block[]) => {
      bodyRef.current = body;
      if (isEditMode) {
        setHasBodyChanged(true);
      } else {
        const hasContent = collectTextFromBlocks(body).trim().length > 0 || Boolean(extractFirstImageUrl(body));
        setHasBodyChanged(hasContent);
      }
    },
    [isEditMode],
  );

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const validated = validatePostInput({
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
      const payload = {
        title: validated.data.title,
        body: validated.data.body,
        description: validated.data.description,
        tags: validated.data.tags,
      };
      const result =
        options.postId !== undefined
          ? await updatePostAction(options.postId, payload)
          : await createPostAction(payload);

      if (!result.ok) {
        if (result.error.code === 'USERNAME_REQUIRED') {
          toast.error(result.error.message);
          router.push(buildAuthCallbackUrl(options.postId !== undefined ? `/write/${options.postId}` : '/write'));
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

      if (!isEditMode) {
        shouldResetOnReentryRef.current = true;
      }
      void queryClient.invalidateQueries({ queryKey: postKeys.lists() });
      toast.success(isEditMode ? postUpdateSuccessMessage : postCreateSuccessMessage);
      startTransition(() => {
        router.push(`/@${result.post.author.username}/${result.post.slug}`);
      });
      dispatch({ type: 'SUBMIT_ENDED' });
    } catch {
      toast.error(isEditMode ? POST_MESSAGES.updateError : POST_MESSAGES.internalError);
      dispatch({ type: 'SUBMIT_ENDED' });
    }
  };

  return {
    isEditMode,
    isDirty,
    isSubmitting,
    editorKey,
    markResetOnLeave,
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
