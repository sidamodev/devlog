'use client';

import type { Block } from '@blocknote/core';
import Editor from '@/components/editor';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { usePostWriteForm } from '@/features/posts/client/use-post-write-form';
import {
  DESCRIPTION_MAX_LENGTH,
  TAG_MAX_COUNT,
  TAG_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from '@/features/posts/shared/post.rules';
import { APP_HEADER_CONTEXT_SLOT_ID, APP_HEADER_ID } from '@/features/posts/ui/post-engagement-bars';
import { cn } from '@/lib/utils';
import { Tag, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';

const WRITE_FORM_ID = 'post-write-form';
const emptySubscribe = () => () => {};

type PostWriteFormProps = {
  postId?: number;
  initialTitle?: string;
  initialDescription?: string;
  isGeneratedDescription?: boolean;
  initialTags?: string[];
  initialBody?: Block[];
};

const adjustTextareaHeight = (textarea: HTMLTextAreaElement | null) => {
  if (!textarea) return;
  textarea.style.height = '0px';
  textarea.style.height = `${textarea.scrollHeight}px`;
};

function WriteHeaderBar({
  isEditMode,
  isSubmitting,
  onCancel,
}: {
  isEditMode: boolean;
  isSubmitting: boolean;
  onCancel: () => void;
}) {
  const portalTarget = useSyncExternalStore(
    emptySubscribe,
    () => document.getElementById(APP_HEADER_CONTEXT_SLOT_ID),
    () => null,
  );

  useEffect(() => {
    const header = document.getElementById(APP_HEADER_ID);
    if (!header) return;

    header.dataset.postBarActive = 'true';
    return () => {
      delete header.dataset.postBarActive;
    };
  }, []);

  if (!portalTarget) {
    return null;
  }

  return createPortal(
    <div className="pointer-events-auto flex w-full max-w-3xl items-center justify-end gap-3 sm:justify-between">
      <span className="hidden text-sm font-medium text-muted-foreground sm:inline">
        {isEditMode ? '게시글 수정' : '새 글 작성'}
      </span>

      <div className="flex items-center gap-2">
        {isEditMode && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isSubmitting}
            onClick={onCancel}
            className="h-8 rounded-full px-3 text-muted-foreground hover:text-foreground"
          >
            취소
          </Button>
        )}

        <Button
          type="submit"
          form={WRITE_FORM_ID}
          size="sm"
          disabled={isSubmitting}
          className="h-8 min-w-16 rounded-full px-4"
        >
          {isEditMode
            ? isSubmitting
              ? '저장 중...'
              : '수정 완료'
            : isSubmitting
              ? '발행 중...'
              : '발행'}
        </Button>
      </div>
    </div>,
    portalTarget,
  );
}

const PostWriteForm = ({
  postId,
  initialTitle,
  initialDescription,
  isGeneratedDescription,
  initialTags,
  initialBody,
}: PostWriteFormProps) => {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const focusEditorRef = useRef<(() => void) | null>(null);

  const [focusedField, setFocusedField] = useState<'title' | 'description' | null>(null);
  const [pendingLeaveTarget, setPendingLeaveTarget] = useState<{ type: 'href'; href: string } | { type: 'back' } | null>(
    null,
  );
  const bypassLeaveGuardRef = useRef(false);

  const {
    isEditMode,
    isDirty,
    isSubmitting,
    editorKey,
    markResetOnLeave,
    title,
    description,
    tags,
    isTagLimitReached,
    tagInput,
    fieldErrors,
    titleLength,
    onTitleChange,
    onDescriptionChange,
    onTagInputChange,
    onTagInputKeyDown,
    onTagInputBlur,
    onTagRemove,
    onBodyChange,
    handleSubmit,
  } = usePostWriteForm({
    postId,
    initialTitle,
    initialDescription,
    isGeneratedDescription,
    initialTags,
    initialBody,
  });

  useEffect(() => {
    const syncHeights = () => {
      adjustTextareaHeight(titleRef.current);
      adjustTextareaHeight(descriptionRef.current);
    };

    syncHeights();
    window.addEventListener('resize', syncHeights, { passive: true });
    return () => window.removeEventListener('resize', syncHeights);
  }, [editorKey]);

  // 내부 SPA 링크(<Link>) 클릭 시 작성 중인 내용이 있으면 이탈 확인 모달 표시
  useEffect(() => {
    if (!isDirty || isSubmitting) return;

    const handleDocumentClick = (event: MouseEvent) => {
      if (bypassLeaveGuardRef.current) return;
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest('a[href]');
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;

      const rawHref = anchor.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) return;

      let nextUrl: URL;
      try {
        nextUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (nextUrl.origin !== window.location.origin) return;
      if (
        nextUrl.pathname === window.location.pathname &&
        nextUrl.search === window.location.search &&
        nextUrl.hash === window.location.hash
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      setPendingLeaveTarget({
        type: 'href',
        href: `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`,
      });
    };

    document.addEventListener('click', handleDocumentClick, true);
    return () => document.removeEventListener('click', handleDocumentClick, true);
  }, [isDirty, isSubmitting]);

  useEffect(() => {
    const handleGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        event.preventDefault();
        formRef.current?.requestSubmit();
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const handleTextareaChange = (e: ChangeEvent<HTMLTextAreaElement>, onChange: (value: string) => void) => {
    const textarea = e.currentTarget;
    adjustTextareaHeight(textarea);
    onChange(textarea.value);
  };

  const handleTitleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      descriptionRef.current?.focus();
    }
  };

  const handleDescriptionKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      focusEditorRef.current?.();
    }
  };

  const handleCancelEdit = () => {
    if (isDirty) {
      setPendingLeaveTarget({ type: 'back' });
      return;
    }
    router.back();
  };

  const handleConfirmLeave = () => {
    if (!pendingLeaveTarget) return;
    const target = pendingLeaveTarget;
    bypassLeaveGuardRef.current = true;
    markResetOnLeave();
    setPendingLeaveTarget(null);

    if (target.type === 'back') {
      router.back();
    } else {
      router.push(target.href);
    }

    window.setTimeout(() => {
      bypassLeaveGuardRef.current = false;
    }, 500);
  };

  const renderTagChip = (tag: string) => (
    <span
      role="button"
      tabIndex={0}
      onClick={() => onTagRemove(tag)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onTagRemove(tag);
        }
      }}
      className="bg-muted text-foreground hover:bg-muted/80 focus-visible:ring-ring/50 inline-flex items-center cursor-pointer select-none rounded-full border border-border px-2.5 py-1 text-xs font-medium max-w-50 focus-visible:outline-none focus-visible:ring-[3px]"
      aria-label={`${tag} 태그 삭제`}
    >
      <span className="truncate">{tag}</span>
      <X className="ml-1 size-3 shrink-0" aria-hidden="true" />
    </span>
  );

  const showTitleCounter = focusedField === 'title' || titleLength > 0;
  const showDescriptionCounter = focusedField === 'description' || description.length > 0;

  return (
    <>
      <WriteHeaderBar
        isEditMode={isEditMode}
        isSubmitting={isSubmitting}
        onCancel={handleCancelEdit}
      />

      <form
        ref={formRef}
        id={WRITE_FORM_ID}
        className="flex w-full flex-col gap-3 pt-2 sm:pt-4"
        onSubmit={handleSubmit}
        noValidate
      >
        <section aria-label="제목 입력란" className="flex flex-col gap-1">
          <label htmlFor="title" className="sr-only">
            제목
          </label>
          <textarea
            ref={titleRef}
            id="title"
            name="title"
            placeholder="제목을 입력하세요"
            value={title}
            autoFocus={!isEditMode}
            onFocus={() => setFocusedField('title')}
            onBlur={() => setFocusedField((prev) => (prev === 'title' ? null : prev))}
            onChange={(e) => handleTextareaChange(e, onTitleChange)}
            onKeyDown={handleTitleKeyDown}
            maxLength={TITLE_MAX_LENGTH}
            rows={1}
            aria-invalid={Boolean(fieldErrors.title?.length)}
            className="min-h-12 w-full resize-none overflow-hidden border-none bg-transparent px-0 py-1 text-3xl sm:text-4xl lg:text-[2.75rem] leading-tight font-extrabold tracking-tight shadow-none outline-none placeholder:text-muted-foreground/50 focus-visible:ring-0"
          />
          {(fieldErrors.title?.[0] || showTitleCounter) && (
            <div className="flex min-h-4 items-center justify-between gap-2 text-xs">
              <span className="text-destructive">{fieldErrors.title?.[0] ?? ''}</span>
              {showTitleCounter && (
                <span
                  className={cn(
                    'tabular-nums transition-colors',
                    titleLength >= TITLE_MAX_LENGTH ? 'text-destructive' : 'text-muted-foreground/70',
                  )}
                >
                  {titleLength}/{TITLE_MAX_LENGTH}
                </span>
              )}
            </div>
          )}
        </section>

        <section aria-label="설명 입력란" className="flex flex-col gap-1">
          <label htmlFor="description" className="sr-only">
            설명
          </label>
          <textarea
            ref={descriptionRef}
            id="description"
            name="description"
            placeholder="설명 (선택)"
            value={description}
            onFocus={() => setFocusedField('description')}
            onBlur={() => setFocusedField((prev) => (prev === 'description' ? null : prev))}
            onChange={(e) => handleTextareaChange(e, onDescriptionChange)}
            onKeyDown={handleDescriptionKeyDown}
            maxLength={DESCRIPTION_MAX_LENGTH}
            rows={1}
            aria-invalid={Boolean(fieldErrors.description?.length)}
            className="w-full resize-none overflow-hidden border-none bg-transparent px-0 py-1 text-sm leading-relaxed text-muted-foreground outline-none placeholder:text-muted-foreground/60"
          />
          {(fieldErrors.description?.[0] || showDescriptionCounter) && (
            <div className="flex min-h-4 items-center justify-between gap-2 text-xs">
              <span className="text-destructive">{fieldErrors.description?.[0] ?? ''}</span>
              {showDescriptionCounter && (
                <span
                  className={cn(
                    'tabular-nums transition-colors',
                    description.length >= DESCRIPTION_MAX_LENGTH ? 'text-destructive' : 'text-muted-foreground/70',
                  )}
                >
                  {description.length}/{DESCRIPTION_MAX_LENGTH}
                </span>
              )}
            </div>
          )}
        </section>

        <section aria-label="태그 입력란" className="flex flex-col gap-1">
          <div
            className="min-h-9 bg-transparent px-0 py-1 flex flex-wrap items-center gap-1.5"
            aria-invalid={Boolean(fieldErrors.tags?.length)}
          >
            <label htmlFor="tags" className="inline-flex h-7 items-center text-muted-foreground/70">
              <Tag className="size-3.5" aria-hidden="true" />
            </label>
            <TooltipProvider>
              {tags.map((tag) =>
                tag.length > 16 ? (
                  <Tooltip key={tag}>
                    <TooltipTrigger asChild>{renderTagChip(tag)}</TooltipTrigger>
                    <TooltipContent side="top">{tag}</TooltipContent>
                  </Tooltip>
                ) : (
                  <span key={tag}>{renderTagChip(tag)}</span>
                ),
              )}
            </TooltipProvider>
            <input
              id="tags"
              name="tags"
              maxLength={TAG_MAX_LENGTH}
              placeholder={
                isTagLimitReached
                  ? `태그는 최대 ${TAG_MAX_COUNT}개까지 입력할 수 있습니다.`
                  : tags.length === 0
                    ? '태그를 입력하세요 (, 또는 스페이스로 구분)'
                    : '태그 추가...'
              }
              value={tagInput}
              onChange={(e) => onTagInputChange(e.target.value)}
              onKeyDown={onTagInputKeyDown}
              onBlur={onTagInputBlur}
              className="min-w-32 flex-1 placeholder:text-muted-foreground/60 border-none bg-transparent px-1 py-1 text-sm outline-none"
              aria-invalid={Boolean(fieldErrors.tags?.length)}
              disabled={isTagLimitReached && !tagInput}
            />
            {tags.length > 0 && (
              <span
                className={cn(
                  'ml-auto shrink-0 text-xs tabular-nums',
                  isTagLimitReached ? 'text-foreground font-medium' : 'text-muted-foreground/70',
                )}
              >
                {tags.length}/{TAG_MAX_COUNT}
              </span>
            )}
          </div>
          {fieldErrors.tags?.[0] && <p className="text-xs text-destructive">{fieldErrors.tags[0]}</p>}
        </section>

        <Separator className="my-1" />

        <section aria-label="본문 입력" className="flex flex-col gap-2">
          {fieldErrors.body?.[0] && <p className="text-xs text-destructive">{fieldErrors.body[0]}</p>}
          <div
            className="min-h-[50dvh] pb-24 cursor-text"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                focusEditorRef.current?.();
              }
            }}
          >
            <Editor key={editorKey} initialContent={initialBody} onChange={onBodyChange} focusRef={focusEditorRef} />
          </div>
        </section>
      </form>

      <Dialog open={pendingLeaveTarget !== null} onOpenChange={(open) => !open && setPendingLeaveTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>페이지를 나갈까요?</DialogTitle>
            <DialogDescription>작성 중인 내용은 저장되지 않고 사라집니다.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPendingLeaveTarget(null)}>
              계속 작성
            </Button>
            <Button type="button" variant="destructive" onClick={handleConfirmLeave}>
              나가기
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default PostWriteForm;
