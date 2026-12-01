'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useDeletePost } from '@/features/posts/client/use-delete-post';
import { cn } from '@/lib/utils';
import { Ellipsis, EllipsisVertical, Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

type PostAuthorMenuProps = {
  postId: number;
  postTitle?: string;
  icon?: 'vertical' | 'horizontal';
  buttonClassName?: string;
  onDeleted?: (authorUsername: string) => void;
};

export function PostAuthorMenu({
  postId,
  postTitle,
  icon = 'horizontal',
  buttonClassName,
  onDeleted,
}: PostAuthorMenuProps) {
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const deleteMutation = useDeletePost({
    onSuccess: onDeleted
      ? (result) => {
          onDeleted(result.authorUsername);
        }
      : undefined,
  });

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync(postId);
      setIsDeleteDialogOpen(false);
    } catch {
      // 에러 토스트는 mutation onError에서 처리
    }
  };

  const TriggerIcon = icon === 'vertical' ? EllipsisVertical : Ellipsis;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="게시글 관리 메뉴"
            onClick={(e) => e.stopPropagation()}
            className={cn(
              'size-8 rounded-md text-muted-foreground transition-colors hover:text-foreground',
              buttonClassName,
            )}
          >
            <TriggerIcon className="size-4" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-28" onClick={(e) => e.stopPropagation()}>
          <DropdownMenuItem asChild className="cursor-pointer">
            <Link href={`/write/${postId}`} prefetch={false}>
              <Pencil className="mr-2 size-3.5" aria-hidden="true" />
              <span>수정</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
            onSelect={() => setIsDeleteDialogOpen(true)}
          >
            <Trash2 className="mr-2 size-3.5" aria-hidden="true" />
            <span>삭제</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog
        open={isDeleteDialogOpen}
        onOpenChange={(open) => {
          if (!deleteMutation.isPending) {
            setIsDeleteDialogOpen(open);
          }
        }}
      >
        <DialogContent className="sm:max-w-sm" onClick={(e) => e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle>게시글을 삭제할까요?</DialogTitle>
            <DialogDescription>
              {postTitle ? (
                <>
                  <span className="font-medium text-foreground">‘{postTitle}’</span> 게시글과 댓글이 영구적으로 삭제되며
                  복구할 수 없습니다.
                </>
              ) : (
                '삭제한 게시글과 댓글은 복구할 수 없습니다.'
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={deleteMutation.isPending}
              onClick={() => setIsDeleteDialogOpen(false)}
              className="px-4"
            >
              취소
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => void handleDelete()}
              className="px-4"
            >
              {deleteMutation.isPending ? '삭제 중...' : '삭제'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
