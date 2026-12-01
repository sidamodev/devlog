'use client';

import { cn } from '@/lib/utils';
import { Check, Copy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

interface CopyButtonProps {
  code: string;
  className?: string;
}

export function CopyButton({ code, className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      toast.error('코드 복사에 실패했습니다.');
    }
  };

  return (
    <button
      type="button"
      data-code-copy-button=""
      onClick={() => void copyToClipboard()}
      className={cn(
        'inline-flex shrink-0 select-none items-center gap-1.5 rounded-md px-2 py-1 font-sans text-xs font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
        copied
          ? 'text-emerald-600 dark:text-emerald-400'
          : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground',
        className,
      )}
      aria-label={copied ? '코드 복사됨' : '코드 복사'}
    >
      {copied ? (
        <>
          <Check className="size-3.5 shrink-0" aria-hidden="true" />
          <span>복사됨</span>
        </>
      ) : (
        <>
          <Copy className="size-3.5 shrink-0" aria-hidden="true" />
          <span>복사</span>
        </>
      )}
    </button>
  );
}
