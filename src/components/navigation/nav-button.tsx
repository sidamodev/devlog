import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import type { ComponentProps } from 'react';
import type { IconType } from 'react-icons';

type NavButtonProps = Omit<ComponentProps<typeof Button>, 'asChild' | 'variant' | 'children'> & {
  Icon: IconType;
  to?: string;
  active: boolean;
  label?: string;
};

const NavButton = ({ Icon, className, to, active, label, ...props }: NavButtonProps) => {
  const buttonClassName = cn(
    'p-0 h-10 w-12 active:scale-90 transition duration-200 text-neutral-400 rounded-xl hover:text-none hover:bg-neutral-200 dark:hover:bg-accent',
    active && 'text-accent-foreground',
    className,
  );

  if (to) {
    return (
      <Button asChild variant="ghost" className={buttonClassName} {...props}>
        <Link href={to} aria-label={label}>
          <Icon className="size-5 sm:size-6" aria-hidden="true" />
        </Link>
      </Button>
    );
  }

  return (
    <Button type="button" variant="ghost" className={buttonClassName} aria-label={label} {...props}>
      <Icon className="size-5 sm:size-6" aria-hidden="true" />
    </Button>
  );
};

export default NavButton;
