import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type EmptyStateVariant = 'plain' | 'dashed' | 'card';

type EmptyStateProps = {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  variant?: EmptyStateVariant;
  className?: string;
};

const VARIANT_CLASSES: Record<EmptyStateVariant, string> = {
  plain: 'min-h-52 px-4 py-12',
  dashed: 'rounded-xl border border-dashed border-border/70 px-4 py-10',
  card: 'rounded-xl border border-border/60 bg-card/90 px-6 py-14',
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  variant = 'plain',
  className,
}: EmptyStateProps) {
  const isCompact = variant === 'dashed';

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        VARIANT_CLASSES[variant],
        className,
      )}
    >
      {Icon ? (
        <div
          className={cn(
            'flex items-center justify-center bg-muted/70 text-muted-foreground',
            isCompact ? 'mb-3 size-9 rounded-md' : 'mb-3.5 size-11 rounded-lg',
          )}
        >
          <Icon className={isCompact ? 'size-4' : 'size-5'} aria-hidden="true" />
        </div>
      ) : null}

      <p
        className={cn(
          'font-semibold tracking-tight text-foreground',
          variant === 'card' ? 'text-base' : 'text-sm',
        )}
      >
        {title}
      </p>

      {description ? (
        <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-muted-foreground sm:text-sm">
          {description}
        </p>
      ) : null}

      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
