'use client';

import { Button } from '@/components/ui/button';
import { COMMENT_MAX_LENGTH } from '@/features/comments/shared/comment.rules';
import { cn } from '@/lib/utils';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';

type CommentFormProps = {
  id?: string;
  initialValue?: string;
  placeholder?: string;
  submitLabel: string;
  pendingLabel?: string;
  isPending?: boolean;
  autoFocus?: boolean;
  compact?: boolean;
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
  onSubmit,
  onCancel,
}: CommentFormProps) {
  const [content, setContent] = useState(initialValue);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const trimmed = content.trim();
  const isOverLimit = content.length > COMMENT_MAX_LENGTH;
  const isUnchanged = initialValue !== '' && trimmed === initialValue.trim();
  const canSubmit = trimmed.length > 0 && !isOverLimit && !isPending && !isUnchanged;

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 240)}px`;
  }, [content]);

  useEffect(() => {
    if (!autoFocus) return;
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.focus();
    const length = textarea.value.length;
    textarea.setSelectionRange(length, length);
  }, [autoFocus]);

  const submitContent = async () => {
    if (!canSubmit) return;
    const succeeded = await onSubmit(trimmed);
    if (succeeded && initialValue === '') {
      setContent('');
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitContent();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing) return;

    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      void submitContent();
      return;
    }

    if (event.key === 'Escape' && onCancel) {
      event.preventDefault();
      onCancel();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        'rounded-xl border border-border/80 bg-card/60 transition-all',
        'focus-within:border-foreground/30 focus-within:ring-2 focus-within:ring-ring/20',
        'dark:bg-card/40',
      )}
    >
      <textarea
        ref={textareaRef}
        id={id}
        value={content}
        onChange={(event) => setContent(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        maxLength={COMMENT_MAX_LENGTH}
        rows={compact ? 2 : 3}
        disabled={isPending}
        aria-label={placeholder}
        className={cn(
          'block w-full resize-none bg-transparent text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/80 focus:outline-none disabled:opacity-60',
          compact ? 'min-h-[72px] px-3.5 pt-3 pb-2' : 'min-h-[88px] px-4 pt-3.5 pb-2',
        )}
      />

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
          <span className="hidden sm:inline text-muted-foreground/60">· ⌘/Ctrl + Enter</span>
        </div>

        <div className="flex items-center gap-1.5">
          {onCancel && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isPending}
              onClick={onCancel}
              className="h-8 rounded-lg px-3 text-xs"
            >
              취소
            </Button>
          )}
          <Button
            type="submit"
            size="sm"
            disabled={!canSubmit}
            className="h-8 rounded-lg px-3.5 text-xs font-medium"
          >
            {isPending ? pendingLabel : submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}
