'use client';

import type { PostCommentsResponse } from '@/features/posts/shared/comment.contracts';
import { PostActionBar } from '@/features/posts/ui/post-action-bar';
import { PostCommentSection } from '@/features/posts/ui/post-comment-section';
import { COMMENT_COMPOSER_INPUT_ID, POST_COMMENTS_SECTION_ID } from '@/features/posts/ui/post-engagement-bars';

type PostFooterProps = {
  postId: number;
  postAuthorId: string;
  likeCount: number;
  commentCount: number;
  bookmarkCount: number;
  initialComments?: PostCommentsResponse | null;
};

const PostFooter = ({
  postId,
  postAuthorId,
  likeCount,
  commentCount,
  bookmarkCount,
  initialComments,
}: PostFooterProps) => {
  const handleFocusComposer = () => {
    const composer = document.getElementById(COMMENT_COMPOSER_INPUT_ID) as HTMLTextAreaElement | null;
    if (composer) {
      composer.focus();
      return;
    }
    document.getElementById(POST_COMMENTS_SECTION_ID)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <footer id={POST_COMMENTS_SECTION_ID} className="mt-10 scroll-mt-20 border-t border-border pt-4 pb-16">
      <PostActionBar
        postId={postId}
        likeCount={likeCount}
        commentCount={commentCount}
        bookmarkCount={bookmarkCount}
        onCommentClick={handleFocusComposer}
        size="md"
      />
      <PostCommentSection
        postId={postId}
        postAuthorId={postAuthorId}
        initialCommentCount={commentCount}
        initialComments={initialComments}
      />
    </footer>
  );
};

export default PostFooter;
