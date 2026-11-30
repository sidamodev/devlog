'use client';

import Logo from '@/assets/logo.svg';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { signIn } from '@/lib/auth-client';
import { buildAuthCallbackUrl } from '@/lib/auth-redirect';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { FaGithub, FaGoogle } from 'react-icons/fa';
import { toast } from 'sonner';

type SocialProvider = 'github' | 'google';

type LoginModalProps = {
  trigger?: ReactNode;
  redirectTo?: string;
  hash?: string;
  title?: string;
  description?: string;
};

const DEFAULT_TITLE = 'devlog 시작하기';
const DEFAULT_DESCRIPTION = '온전히 생각에 집중할 수 있는 나만의 공간';

export function LoginModal({
  trigger,
  redirectTo,
  hash,
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
}: LoginModalProps) {
  const [open, setOpen] = useState(false);
  const [pendingProvider, setPendingProvider] = useState<SocialProvider | null>(null);

  const resolveTargetPath = () => {
    if (redirectTo) return redirectTo;
    if (typeof window === 'undefined') return '/';

    const base = `${window.location.pathname}${window.location.search}`;
    if (!hash) return base;

    const normalizedHash = hash.startsWith('#') ? hash : `#${hash}`;
    return `${base}${normalizedHash}`;
  };

  const handleSocialSignIn = async (provider: SocialProvider) => {
    if (pendingProvider) return;
    setPendingProvider(provider);

    try {
      const callbackURL = buildAuthCallbackUrl(resolveTargetPath());
      const result = await signIn.social({ provider, callbackURL });
      if (result?.error) {
        toast.error('로그인을 시작하지 못했습니다. 잠시 후 다시 시도해주세요.');
        setPendingProvider(null);
      }
    } catch {
      toast.error('로그인을 시작하지 못했습니다. 잠시 후 다시 시도해주세요.');
      setPendingProvider(null);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          setPendingProvider(null);
        }
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <Button
            variant="ghost"
            className="h-8 rounded-full px-3 text-sm font-medium text-muted-foreground hover:bg-muted/80 hover:text-foreground transition-all"
          >
            로그인
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="gap-0 p-0 sm:max-w-105 sm:rounded-2xl border-border/40 shadow-2xl overflow-hidden duration-300">
        <div className="flex flex-col items-center justify-center px-8 pb-6 pt-10 text-center">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted/50 ring-1 ring-border/50 shadow-sm transition-transform duration-500 hover:scale-105 hover:rotate-3">
            <Logo className="h-8 w-8 text-foreground" />
          </div>
          <DialogHeader>
            <DialogTitle className="text-center text-2xl font-semibold tracking-tight text-balance">
              {title}
            </DialogTitle>
            <DialogDescription className="text-center text-[15px] mt-2 leading-relaxed text-pretty">
              {description}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="flex flex-col gap-3 px-8 pb-10">
          <Button
            type="button"
            variant="outline"
            disabled={pendingProvider !== null}
            className="h-12 w-full rounded-xl text-[15px] font-medium shadow-sm transition-all duration-300 hover:bg-muted hover:shadow-md active:scale-[0.98]"
            onClick={() => void handleSocialSignIn('github')}
          >
            <FaGithub className="mr-3 h-5 w-5" />
            {pendingProvider === 'github' ? 'GitHub로 이동 중...' : 'GitHub로 계속하기'}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={pendingProvider !== null}
            className="h-12 w-full rounded-xl text-[15px] font-medium shadow-sm transition-all duration-300 hover:bg-muted hover:shadow-md active:scale-[0.98]"
            onClick={() => void handleSocialSignIn('google')}
          >
            <FaGoogle className="mr-3 h-5 w-5 text-muted-foreground" />
            {pendingProvider === 'google' ? 'Google로 이동 중...' : 'Google로 계속하기'}
          </Button>
          <p className="mt-2 text-center text-xs leading-relaxed text-muted-foreground">
            계속 진행하면{' '}
            <Link
              href="/terms"
              onClick={() => setOpen(false)}
              className="underline underline-offset-4 hover:text-foreground"
            >
              이용약관
            </Link>{' '}
            및{' '}
            <Link
              href="/privacy"
              onClick={() => setOpen(false)}
              className="underline underline-offset-4 hover:text-foreground"
            >
              개인정보처리방침
            </Link>
            에 동의하게 됩니다.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
