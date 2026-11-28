'use client';
import { LoginModal } from '@/components/auth/login-modal';
import NavButton from '@/components/navigation/nav-button';
import { usePathname, useSelectedLayoutSegment } from 'next/navigation';
import { LuChartLine, LuHouse, LuSearch, LuSquarePen, LuUser } from 'react-icons/lu';

type AppNavProps = {
  profileHref?: string;
};

const NAV_CLASS_NAME =
  'fixed bottom-0 z-50 flex h-16 w-full items-center border-t bg-background sm:top-16 sm:h-[calc(100dvh-4rem)] sm:w-20 sm:flex-col sm:border-t-0 sm:bg-transparent';

const WRITE_BUTTON_CLASS = 'bg-neutral-200 dark:bg-neutral-700';

export const AppNavFallback = () => (
  <nav className={NAV_CLASS_NAME} aria-label="주 메뉴">
    <div className="flex sm:flex-col justify-around sm:justify-center sm:items-center flex-1 sm:gap-6">
      <NavButton to="/" active={false} Icon={LuHouse} label="홈" />
      <NavButton to="/search" active={false} Icon={LuSearch} label="검색" />
      <NavButton active={false} Icon={LuSquarePen} className={WRITE_BUTTON_CLASS} label="글쓰기" />
      <NavButton to="/stats" active={false} Icon={LuChartLine} label="통계" />
      <NavButton active={false} Icon={LuUser} label="프로필" />
    </div>
    <div className="hidden sm:block h-16" />
  </nav>
);

const normalizePath = (value: string): string => {
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    decoded = value;
  }
  return decoded.replace(/\/+$/, '').toLowerCase();
};

const AppNav = ({ profileHref }: AppNavProps) => {
  const segment = useSelectedLayoutSegment();
  const pathname = usePathname();
  const isAuthenticated = Boolean(profileHref);
  const isOwnProfileActive = Boolean(profileHref && pathname && normalizePath(pathname) === normalizePath(profileHref));

  return (
    <nav className={NAV_CLASS_NAME} aria-label="주 메뉴">
      <div className="flex sm:flex-col justify-around sm:justify-center sm:items-center flex-1 sm:gap-6">
        <NavButton to="/" active={segment === null} Icon={LuHouse} label="홈" />
        <NavButton to="/search" active={segment === 'search'} Icon={LuSearch} label="검색" />
        {isAuthenticated ? (
          <NavButton to="/write" active={segment === 'write'} Icon={LuSquarePen} className={WRITE_BUTTON_CLASS} label="글쓰기" />
        ) : (
          <LoginModal
            trigger={<NavButton active={false} Icon={LuSquarePen} className={WRITE_BUTTON_CLASS} label="글쓰기" />}
          />
        )}
        <NavButton to="/stats" active={segment === 'stats'} Icon={LuChartLine} label="통계" />
        {profileHref ? (
          <NavButton to={profileHref} active={isOwnProfileActive} Icon={LuUser} label="프로필" />
        ) : (
          <LoginModal trigger={<NavButton active={false} Icon={LuUser} label="프로필" />} />
        )}
      </div>
      <div className="hidden sm:block h-16" />
    </nav>
  );
};
export default AppNav;
