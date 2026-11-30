'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { postKeys } from '@/features/posts/shared/post-query-keys';
import { deleteUserAccountAction, updateUserProfileAction } from '@/features/users/server/actions';
import {
  PROFILE_BIO_MAX_LENGTH,
  PROFILE_MESSAGES,
  PROFILE_NAME_MAX_LENGTH,
  PROFILE_URL_MAX_LENGTH,
  validateProfileUpdateInput,
} from '@/features/users/shared/profile.rules';
import { signOut } from '@/lib/auth-client';
import { cn } from '@/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { FaGithub, FaGoogle } from 'react-icons/fa';
import { LuCamera, LuGlobe, LuSettings } from 'react-icons/lu';
import { toast } from 'sonner';

type SettingsTab = 'profile' | 'account';

type ProfileSettingsModalProps = {
  profile: {
    username: string;
    name: string | null;
    bio: string | null;
    githubUrl: string | null;
    websiteUrl: string | null;
    image: string | null;
  };
  account: {
    email: string | null;
    providers: string[];
  };
};

const getInitial = (name: string, username: string) =>
  (name.trim().charAt(0) || username.charAt(0)).toUpperCase();

const ProviderBadge = ({ providerId }: { providerId: string }) => {
  const normalized = providerId.toLowerCase();

  if (normalized === 'github') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-muted/70 px-2.5 py-1 text-xs font-medium text-foreground/80">
        <FaGithub className="size-3.5" aria-hidden="true" />
        GitHub
      </span>
    );
  }

  if (normalized === 'google') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-muted/70 px-2.5 py-1 text-xs font-medium text-foreground/80">
        <FaGoogle className="size-3" aria-hidden="true" />
        Google
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-muted/70 px-2.5 py-1 text-xs font-medium text-foreground/80 capitalize">
      {providerId}
    </span>
  );
};

export function ProfileSettingsModal({ profile, account }: ProfileSettingsModalProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');

  const initialName = profile.name ?? profile.username;
  const initialBio = profile.bio ?? '';
  const initialGithubUrl = profile.githubUrl ?? '';
  const initialWebsiteUrl = profile.websiteUrl ?? '';
  const initialImage = profile.image ?? null;

  const [name, setName] = useState(initialName);
  const [bio, setBio] = useState(initialBio);
  const [githubUrl, setGithubUrl] = useState(initialGithubUrl);
  const [websiteUrl, setWebsiteUrl] = useState(initialWebsiteUrl);
  const [image, setImage] = useState<string | null>(initialImage);
  const [isSaving, setIsSaving] = useState(false);

  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [confirmUsername, setConfirmUsername] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const isBusy = isSaving || isDeleting;

  const resetModalState = () => {
    setActiveTab('profile');
    setName(profile.name ?? profile.username);
    setBio(profile.bio ?? '');
    setGithubUrl(profile.githubUrl ?? '');
    setWebsiteUrl(profile.websiteUrl ?? '');
    setImage(profile.image ?? null);
    setIsConfirmingDelete(false);
    setConfirmUsername('');
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (isBusy) return;
    if (nextOpen) {
      resetModalState();
    }
    setOpen(nextOpen);
  };

  const trimmedName = name.replace(/\r?\n/g, ' ').trim();
  const trimmedBio = bio.replace(/\r\n?/g, '\n').trim();
  const hasProfileChanges =
    trimmedName !== initialName.trim() ||
    trimmedBio !== initialBio.trim() ||
    githubUrl.trim() !== initialGithubUrl.trim() ||
    websiteUrl.trim() !== initialWebsiteUrl.trim() ||
    image !== initialImage;

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy || !hasProfileChanges) return;

    const validated = validateProfileUpdateInput({ name, bio, githubUrl, websiteUrl, image });
    if (!validated.ok) {
      toast.error(validated.message);
      return;
    }

    setIsSaving(true);
    try {
      const result = await updateUserProfileAction({
        name: validated.data.name,
        bio: validated.data.bio,
        githubUrl: validated.data.githubUrl,
        websiteUrl: validated.data.websiteUrl,
        image: validated.data.image,
      });

      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      void queryClient.invalidateQueries({ queryKey: postKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: postKeys.viewerReactions() });
      toast.success(PROFILE_MESSAGES.updateSuccess);
      setOpen(false);
      router.refresh();
    } catch {
      toast.error(PROFILE_MESSAGES.updateFailed);
    } finally {
      setIsSaving(false);
    }
  };

  const handleImageUploadClick = () => {
    toast.info('프로필 이미지 변경 기능은 준비 중입니다.');
  };

  const isDeleteConfirmMatched = confirmUsername.trim().toLowerCase() === profile.username.toLowerCase();

  const handleDeleteAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy || !isDeleteConfirmMatched) return;

    setIsDeleting(true);
    try {
      const result = await deleteUserAccountAction({ confirmUsername });
      if (!result.ok) {
        toast.error(result.message);
        setIsDeleting(false);
        return;
      }

      try {
        await signOut();
      } catch {
        // DB에서 세션은 이미 cascade 삭제됨
      }

      queryClient.setQueryData(postKeys.viewerReactions(), {
        authenticated: false,
        viewer: null,
        likedPostIds: [],
        bookmarkedPostIds: [],
      });
      void queryClient.invalidateQueries({ queryKey: postKeys.lists() });

      toast.success(PROFILE_MESSAGES.deleteSuccess);
      setOpen(false);
      router.replace('/');
      router.refresh();
    } catch {
      toast.error(PROFILE_MESSAGES.deleteFailed);
      setIsDeleting(false);
    }
  };

  const fieldClassName =
    'rounded-lg border-border/70 bg-muted/20 text-sm shadow-none transition-colors placeholder:text-muted-foreground/60 hover:border-border focus-visible:border-ring focus-visible:bg-background focus-visible:ring-1 focus-visible:ring-ring/40 dark:bg-input/25 dark:focus-visible:bg-background';

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label="프로필 설정"
          className="group h-8 shrink-0 gap-1.5 rounded-full border-border/70 bg-transparent px-3 text-xs font-medium text-muted-foreground shadow-none transition-colors hover:border-border hover:bg-muted/50 hover:text-foreground dark:bg-transparent dark:hover:bg-muted/40"
        >
          <LuSettings
            className="size-3.5 transition-transform duration-300 group-hover:rotate-45"
            aria-hidden="true"
          />
          <span>설정</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto border-border/50 p-0 shadow-2xl sm:max-w-[440px] sm:rounded-2xl">
        <Tabs
          value={activeTab}
          onValueChange={(next) => {
            if (isBusy) return;
            setActiveTab(next as SettingsTab);
            setIsConfirmingDelete(false);
            setConfirmUsername('');
          }}
          className="w-full gap-0"
        >
          <div className="px-6 pt-5">
            <DialogHeader className="text-left">
              <DialogTitle className="text-base font-semibold tracking-tight">설정</DialogTitle>
              <DialogDescription className="sr-only">프로필 정보와 계정을 관리합니다.</DialogDescription>
            </DialogHeader>
          </div>

          <TabsList variant="line" className="mt-2 w-full justify-start gap-4 border-b border-border/60 px-6">
            <TabsTrigger value="profile" className="flex-none px-1 text-[13px]">
              프로필
            </TabsTrigger>
            <TabsTrigger value="account" className="flex-none px-1 text-[13px]">
              계정
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <form onSubmit={handleProfileSubmit} noValidate>
              <div className="space-y-4 px-6 py-5">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleImageUploadClick}
                    aria-label="프로필 이미지 변경"
                    className="group relative shrink-0 rounded-full focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none"
                  >
                    <Avatar className="size-14 ring-1 ring-border/60">
                      <AvatarImage src={image ?? undefined} alt={`${trimmedName || profile.username} avatar`} />
                      <AvatarFallback className="text-base font-semibold">
                        {getInitial(name, profile.username)}
                      </AvatarFallback>
                    </Avatar>
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <LuCamera className="size-4" />
                    </span>
                  </button>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-foreground">프로필 사진</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={handleImageUploadClick}
                        className="h-7 rounded-full border-border/70 px-3 text-xs font-normal shadow-none"
                      >
                        변경
                      </Button>
                      {image !== null && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => setImage(null)}
                          className="h-7 rounded-full px-2.5 text-xs font-normal text-muted-foreground hover:text-foreground"
                        >
                          기본 이미지
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="profile-name" className="text-xs font-medium text-muted-foreground">
                      이름
                    </label>
                    <span
                      className={cn(
                        'text-[11px] tabular-nums',
                        trimmedName.length >= PROFILE_NAME_MAX_LENGTH
                          ? 'text-destructive'
                          : 'text-muted-foreground/70',
                      )}
                    >
                      {trimmedName.length}/{PROFILE_NAME_MAX_LENGTH}
                    </span>
                  </div>
                  <Input
                    id="profile-name"
                    name="name"
                    value={name}
                    maxLength={PROFILE_NAME_MAX_LENGTH}
                    disabled={isBusy}
                    onChange={(event) => setName(event.target.value.replace(/\r?\n/g, ' '))}
                    placeholder="이름을 입력하세요"
                    className={fieldClassName}
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="profile-bio" className="text-xs font-medium text-muted-foreground">
                      자기소개
                    </label>
                    <span
                      className={cn(
                        'text-[11px] tabular-nums',
                        bio.length >= PROFILE_BIO_MAX_LENGTH ? 'text-destructive' : 'text-muted-foreground/70',
                      )}
                    >
                      {bio.length}/{PROFILE_BIO_MAX_LENGTH}
                    </span>
                  </div>
                  <textarea
                    id="profile-bio"
                    name="bio"
                    value={bio}
                    maxLength={PROFILE_BIO_MAX_LENGTH}
                    rows={3}
                    disabled={isBusy}
                    onChange={(event) => setBio(event.target.value)}
                    placeholder="간단한 자기소개를 입력하세요"
                    className={cn(
                      'flex w-full resize-none border px-3 py-2 outline-none disabled:cursor-not-allowed disabled:opacity-50',
                      fieldClassName,
                    )}
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-muted-foreground">링크</span>
                  <div className="space-y-2">
                    <div className="relative">
                      <FaGithub
                        className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground/80"
                        aria-hidden="true"
                      />
                      <Input
                        id="profile-github-url"
                        name="githubUrl"
                        value={githubUrl}
                        maxLength={PROFILE_URL_MAX_LENGTH}
                        disabled={isBusy}
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        onChange={(event) => setGithubUrl(event.target.value)}
                        placeholder="github.com/username"
                        aria-label="GitHub 프로필 주소"
                        className={cn('pl-8', fieldClassName)}
                      />
                    </div>

                    <div className="relative">
                      <LuGlobe
                        className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground/80"
                        aria-hidden="true"
                      />
                      <Input
                        id="profile-website-url"
                        name="websiteUrl"
                        value={websiteUrl}
                        maxLength={PROFILE_URL_MAX_LENGTH}
                        disabled={isBusy}
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        onChange={(event) => setWebsiteUrl(event.target.value)}
                        placeholder="https://example.com"
                        aria-label="웹사이트 주소"
                        className={cn('pl-8', fieldClassName)}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-border/50 px-6 py-3.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => setOpen(false)}
                  className="h-8 rounded-full px-3.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  취소
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isBusy || !hasProfileChanges}
                  className="h-8 rounded-full px-4 text-xs"
                >
                  {isSaving ? '저장 중...' : '저장'}
                </Button>
              </div>
            </form>
          </TabsContent>

          <TabsContent value="account">
            {!isConfirmingDelete ? (
              <div className="divide-y divide-border/60 px-6 py-1">
                <div className="flex items-center justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">아이디</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      프로필과 게시글 주소에 사용되며 변경할 수 없습니다.
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-muted/70 px-2.5 py-1 text-xs font-medium text-foreground/80">
                    @{profile.username}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">로그인 계정</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {account.email ?? '소셜 로그인으로 연결된 계정입니다.'}
                    </p>
                  </div>
                  {account.providers.length > 0 ? (
                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                      {account.providers.map((providerId) => (
                        <ProviderBadge key={providerId} providerId={providerId} />
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">회원 탈퇴</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      작성한 게시글과 계정 정보가 영구적으로 삭제됩니다.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => setIsConfirmingDelete(true)}
                    className="h-8 shrink-0 rounded-full px-3 text-xs font-medium text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    탈퇴하기
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleDeleteAccount}>
                <div className="space-y-4 px-6 py-5">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">정말 탈퇴하시겠어요?</h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      탈퇴하면 작성한 모든 게시글, 댓글, 좋아요, 북마크 및 계정 정보가 영구적으로 삭제되며 복구할 수
                      없습니다.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="delete-confirm-username" className="block text-xs text-muted-foreground">
                      계속하려면 아래에 아이디(<span className="font-medium text-foreground">{profile.username}</span>
                      )를 입력하세요.
                    </label>
                    <Input
                      id="delete-confirm-username"
                      value={confirmUsername}
                      disabled={isDeleting}
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      onChange={(event) => setConfirmUsername(event.target.value)}
                      placeholder={profile.username}
                      className={fieldClassName}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-border/50 px-6 py-3.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isDeleting}
                    onClick={() => {
                      setIsConfirmingDelete(false);
                      setConfirmUsername('');
                    }}
                    className="h-8 rounded-full px-3.5 text-xs text-muted-foreground hover:text-foreground"
                  >
                    돌아가기
                  </Button>
                  <Button
                    type="submit"
                    variant="destructive"
                    size="sm"
                    disabled={isDeleting || !isDeleteConfirmMatched}
                    className="h-8 rounded-full px-4 text-xs"
                  >
                    {isDeleting ? '탈퇴 처리 중...' : '영구 탈퇴'}
                  </Button>
                </div>
              </form>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
