import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ComponentProps } from 'react';

type NavButtonProps = Omit<ComponentProps<typeof Button>, 'asChild' | 'variant' | 'children'> & {
  Icon: LucideIcon;
  to?: string;
  active: boolean;
  label?: string;
  variant?: 'default' | 'action';
};

const NavButton = ({ Icon, className, to, active, label, variant = 'default', ...props }: NavButtonProps) => {
  const isAction = variant === 'action';

  const buttonClassName = cn(
    'relative p-0 h-10 w-12 rounded-lg active:scale-90 transition-all duration-200',
    isAction
      ? active
        ? 'border border-foreground bg-foreground text-background shadow-xs hover:bg-foreground/90 hover:text-background dark:hover:bg-foreground/90 dark:hover:text-background'
        : 'border border-border/80 bg-card text-foreground/85 shadow-2xs hover:border-foreground/30 hover:bg-card hover:text-foreground hover:shadow-xs dark:border-border/90 dark:bg-card/90 dark:hover:border-foreground/35 dark:hover:bg-secondary/80'
      : cn(
          'text-muted-foreground hover:bg-muted/70 hover:text-foreground dark:hover:bg-accent/70',
          active && 'text-foreground',
        ),
    className,
  );

  const iconStrokeWidth = isAction ? (active ? 2.1 : 1.85) : active ? 2.25 : 1.75;

  const content = (
    <>
      <Icon className="size-5 sm:size-6" strokeWidth={iconStrokeWidth} aria-hidden="true" />
      {!isAction ? (
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute bottom-0.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-foreground transition-all duration-200 sm:bottom-auto sm:left-0.5 sm:top-1/2 sm:translate-x-0 sm:-translate-y-1/2',
            active ? 'scale-100 opacity-100' : 'scale-0 opacity-0',
          )}
        />
      ) : null}
    </>
  );

  const buttonNode = to ? (
    <Button asChild variant="ghost" className={buttonClassName} {...props}>
      <Link
        href={to}
        aria-label={label}
        aria-current={active ? 'page' : undefined}
        onClick={() => {
          if (active && window.scrollY > 0) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
      >
        {content}
      </Link>
    </Button>
  ) : (
    <Button type="button" variant="ghost" className={buttonClassName} aria-label={label} {...props}>
      {content}
    </Button>
  );

  if (!label) {
    return buttonNode;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>{buttonNode}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={8} className="hidden sm:block">
        {label}
      </TooltipContent>
    </Tooltip>
  );
};

export default NavButton;
