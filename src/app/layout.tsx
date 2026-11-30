import Providers from '@/app/providers';
import { AppFooter } from '@/components/footer/app-footer';
import AppHeader from '@/components/header/app-header';
import AppNav, { AppNavFallback } from '@/components/navigation/app-nav';
import { ScrollToTopOnNavigate } from '@/components/scroll-to-top-on-navigate';
import { getCurrentUser } from '@/features/users/server/service';
import { THEME_INIT_SCRIPT } from '@/lib/theme-script';
import { Analytics } from '@vercel/analytics/next';
import type { Metadata, Viewport } from 'next';
import { Fira_Code } from 'next/font/google';
import localFont from 'next/font/local';
import { Suspense } from 'react';
import './globals.css';

const pretendard = localFont({
  src: './fonts/PretendardVariable.woff2',
  display: 'swap',
  weight: '45 920', // WebKit 렌더링 버그 방지용 필수
  variable: '--font-pretendard',
});

const firaCode = Fira_Code({
  subsets: ['latin'],
  variable: '--font-fira-code',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'devlog',
  description: 'devlog — 개발자를 위한 기술 블로그 및 기록 공간',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  interactiveWidget: 'resizes-content',
};

async function AppNavWithProfile() {
  const currentUser = await getCurrentUser();
  const profileHref = currentUser
    ? currentUser.username
      ? `/@${currentUser.username}`
      : '/onboarding/username'
    : undefined;

  return <AppNav profileHref={profileHref} />;
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        className={`${pretendard.variable} ${firaCode.variable} font-sans antialiased bg-accent/60 dark:bg-background`}
      >
        <Providers>
          <Suspense fallback={null}>
            <ScrollToTopOnNavigate />
          </Suspense>
          <div className="flex min-h-screen flex-col">
            <AppHeader />
            <Suspense fallback={<AppNavFallback />}>
              <AppNavWithProfile />
            </Suspense>
            <div className="flex flex-1 flex-col min-w-0 mt-16 pb-[calc(3.75rem+env(safe-area-inset-bottom))] sm:pb-0">
              <main className="flex flex-1 justify-center p-4 sm:ml-20">{children}</main>
              <AppFooter />
            </div>
          </div>
        </Providers>
        <Analytics />
      </body>
    </html>
  );
}
