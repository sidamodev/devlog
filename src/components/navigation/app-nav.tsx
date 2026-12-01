'use client';
import { LoginModal } from '@/components/auth/login-modal';
import NavButton from '@/components/navigation/nav-button';
import { PROFILE_REDIRECT_SENTINEL } from '@/lib/auth-redirect';
import { safeDecodeURIComponent } from '@/lib/safe-url';
import { usePathname, useSelectedLayoutSegment } from 'next/navigation';
import { LuChartLine, LuHouse, LuSearch, LuSquarePen, LuUser } from 'react-icons/lu';

type AppNavProps = {
  profileHref?: string;
};

const NAV_CLASS_NAME =
  'fixed bottom-0 z-50 flex h-[calc(3.75rem+env(safe-area-inset-bottom))] w-full items-center border-t border-border/60 bg-neutral-50/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:bg-background/85 sm:top-16 sm:h-[calc(100dvh-4rem)] sm:w-20 sm:flex-col sm:border-t-0 sm:bg-transparent sm:pb-0 sm:backdrop-blur-none sm:dark:bg-transparent';

const WRITE_BUTTON_CLASS = 'bg-secondary text-foreground hover:bg-secondary/80';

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

const normalizePath = (value: string): string => safeDecodeURIComponent(value).replace(/\/+$/, '').toLowerCase();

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
            redirectTo="/write"
            title="글을 작성하려면 로그인하세요"
            description="로그인하고 나만의 개발 기록을 남겨보세요."
            trigger={<NavButton active={false} Icon={LuSquarePen} className={WRITE_BUTTON_CLASS} label="글쓰기" />}
          />
        )}
        {isAuthenticated ? (
          <NavButton to="/stats" active={segment === 'stats'} Icon={LuChartLine} label="통계" />
        ) : (
          <LoginModal
            redirectTo="/stats"
            title="내 통계를 보려면 로그인하세요"
            description="로그인하고 내 글의 조회수와 독자 반응 인사이트를 확인해보세요."
            trigger={<NavButton active={false} Icon={LuChartLine} label="통계" />}
          />
        )}
        {profileHref ? (
          <NavButton to={profileHref} active={isOwnProfileActive} Icon={LuUser} label="프로필" />
        ) : (
          <LoginModal
            redirectTo={PROFILE_REDIRECT_SENTINEL}
            title="내 프로필을 보려면 로그인하세요"
            description="로그인하고 작성한 글과 북마크를 확인해보세요."
            trigger={<NavButton active={false} Icon={LuUser} label="프로필" />}
          />
        )}
      </div>
      <div className="hidden sm:block h-16" />
    </nav>
  );
};
export default AppNav;
