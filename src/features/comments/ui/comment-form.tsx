'use client';

import { Button } from '@/components/ui/button';
import { Kbd, KbdGroup } from '@/components/ui/kbd';
import { COMMENT_MAX_LENGTH } from '@/features/comments/shared/comment.rules';
import { cn } from '@/lib/utils';
import { useEffect, useRef, useState, type FocusEvent, type FormEvent, type KeyboardEvent } from 'react';

type CommentFormProps = {
  id?: string;
  initialValue?: string;
  placeholder?: string;
  submitLabel: string;
  pendingLabel?: string;
  isPending?: boolean;
  autoFocus?: boolean;
  compact?: boolean;
  collapsible?: boolean;
  onSubmit: (content: string) => Promise<boolean> | boolean;
  onCancel?: () => void;
};

export function CommentForm({
  id,
  initialValue = '',
  placeholder = '생각을 남겨보세요...',
  submitLabel,
  pendingLabel = '처리 중...',
  isPending = false,
  autoFocus = false,
  compact = false,
  collapsible = false,
  onSubmit,
  onCancel,
}: CommentFormProps) {
  const [content, setContent] = useState(initialValue);
  const [isExpanded, setIsExpanded] = useState(!collapsible || initialValue !== '');
  const formRef = useRef<HTMLFormElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const trimmed = content.trim();
  const isOverLimit = content.length > COMMENT_MAX_LENGTH;
  const isUnchanged = initialValue !== '' && trimmed === initialValue.trim();
  const canSubmit = trimmed.length > 0 && !isOverLimit && !isPending && !isUnchanged;
  const expanded = !collapsible || isExpanded || content.length > 0 || isPending;

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    if (!expanded || content.length === 0) {
      textarea.style.height = '';
      return;
    }

    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 240)}px`;
  }, [content, expanded]);

  useEffect(() => {
    if (!autoFocus) return;
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.focus();
    const length = textarea.value.length;
    textarea.setSelectionRange(length, length);
  }, [autoFocus]);

  const collapseForm = () => {
    setContent('');
    setIsExpanded(false);
    textareaRef.current?.blur();
  };

  const submitContent = async () => {
    if (!canSubmit) return;
    const succeeded = await onSubmit(trimmed);
    if (succeeded && initialValue === '') {
      setContent('');
      if (collapsible) {
        setIsExpanded(false);
        textareaRef.current?.blur();
      }
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitContent();
  };

  const handleFormBlur = (event: FocusEvent<HTMLFormElement>) => {
    if (!collapsible || isPending || content.length > 0) return;
    const nextTarget = event.relatedTarget as Node | null;
    if (nextTarget && formRef.current?.contains(nextTarget)) return;
    setIsExpanded(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing) return;

    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      void submitContent();
      return;
    }

    if (event.key === 'Escape') {
      if (onCancel) {
        event.preventDefault();
        onCancel();
      } else if (collapsible && content.length === 0) {
        event.preventDefault();
        collapseForm();
      }
    }
  };

  const showCancelButton = Boolean(onCancel) || collapsible;

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      onBlur={handleFormBlur}
      className={cn(
        'rounded-lg border border-border/70 bg-background/90 shadow-2xs transition-all duration-200 ease-out dark:bg-card/80',
        expanded
          ? 'focus-within:border-foreground/30 focus-within:bg-background focus-within:ring-2 focus-within:ring-ring/15 dark:focus-within:bg-card'
          : 'cursor-text hover:border-foreground/25 hover:bg-background dark:hover:bg-card',
      )}
    >
      <textarea
        ref={textareaRef}
        id={id}
        value={content}
        onFocus={() => {
          if (collapsible) setIsExpanded(true);
        }}
        onChange={(event) => setContent(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        maxLength={COMMENT_MAX_LENGTH}
        rows={collapsible ? 1 : compact ? 2 : 3}
        disabled={isPending}
        aria-label={placeholder}
        className={cn(
          'block w-full resize-none bg-transparent text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/80 transition-[min-height,padding] duration-200 ease-out focus:outline-none disabled:opacity-60',
          !expanded
            ? 'min-h-[46px] overflow-hidden px-4 py-3'
            : compact
              ? 'min-h-[72px] px-3.5 pt-3 pb-2'
              : 'min-h-[88px] px-4 pt-3.5 pb-2',
        )}
      />

      <div
        aria-hidden={!expanded}
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-200 ease-out',
          expanded ? 'grid-rows-[1fr] opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="overflow-hidden">
          <div
            className={cn(
              'flex items-center justify-between gap-2 border-t border-border/50',
              compact ? 'px-3 py-2' : 'px-3.5 py-2',
            )}
          >
            <div className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
              <span className={cn(content.length > COMMENT_MAX_LENGTH * 0.9 && 'text-destructive font-medium')}>
                {content.length} / {COMMENT_MAX_LENGTH}
              </span>
              <span className="hidden items-center gap-1.5 text-muted-foreground/60 sm:inline-flex">
                <span aria-hidden="true">·</span>
                <KbdGroup>
                  <Kbd>⌘/Ctrl</Kbd>
                  <Kbd>Enter</Kbd>
                </KbdGroup>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {showCancelButton && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  tabIndex={expanded ? undefined : -1}
                  disabled={isPending}
                  onClick={onCancel ?? collapseForm}
                  className="h-8 rounded-md px-3 text-xs text-muted-foreground hover:text-foreground"
                >
                  취소
                </Button>
              )}
              <Button
                type="submit"
                size="sm"
                tabIndex={expanded ? undefined : -1}
                disabled={!canSubmit}
                className="h-8 rounded-md px-3.5 text-xs font-medium"
              >
                {isPending ? pendingLabel : submitLabel}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
