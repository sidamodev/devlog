import { LoginModal } from '@/components/auth/login-modal';
import { UserDropdown } from '@/components/auth/user-dropdown';
import { AppHeaderShell } from '@/components/header/app-header-shell';
import LogoButton from '@/components/navigation/logo-button';
import ThemeSwitcher from '@/components/theme-switcher/theme-switcher';
import { getCurrentUser } from '@/features/users/server/service';
import { Suspense } from 'react';

async function HeaderAuth() {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return <LoginModal />;
  }

  const profileHref = currentUser.username ? `/@${currentUser.username}` : '/onboarding/username';

  return (
    <UserDropdown
      profileHref={profileHref}
      user={{
        name: currentUser.name,
        email: currentUser.email,
        image: currentUser.image,
      }}
    />
  );
}

const AppHeader = () => {
  return (
    <AppHeaderShell>
      <LogoButton className="relative z-10 shrink-0 sm:ml-2" />
      <div
        id="app-header-context-slot"
        className="flex min-w-0 flex-1 items-center justify-end sm:justify-center sm:max-[1160px]:pl-14 sm:max-[1160px]:pr-4 min-[1160px]:pointer-events-none min-[1160px]:absolute min-[1160px]:inset-y-0 min-[1160px]:left-20 min-[1160px]:right-0 min-[1160px]:px-4"
      />
      <div className="relative z-10 flex shrink-0 items-center gap-2 sm:gap-4 sm:pr-2 max-sm:group-data-[post-bar-active=true]/header:hidden">
        <ThemeSwitcher />
        <Suspense fallback={<div className="h-8 w-14" aria-hidden="true" />}>
          <HeaderAuth />
        </Suspense>
      </div>
    </AppHeaderShell>
  );
};
export default AppHeader;
