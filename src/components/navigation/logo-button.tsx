'use client';

import Logo from '@/assets/logo.svg';
import { cn } from '@/lib/utils';
import Link from 'next/link';

const LogoButton = ({ className }: { className?: string }) => {
  return (
    <Link
      href="/"
      aria-label="devlog 홈"
      onClick={(event) => {
        if (window.location.pathname === '/' && window.scrollY > 0) {
          event.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }}
      className={cn(
        'flex justify-center items-center p-0 h-14 rounded-lg active:scale-100 transition duration-300 text-accent-foreground dark:hover:bg-transparent hover:bg-transparent sm:hover:scale-110',
        className,
      )}
    >
      <Logo className="size-6" />
    </Link>
  );
};
export default LogoButton;
