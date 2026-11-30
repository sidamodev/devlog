import type { PostCommentsResponse } from '@/features/posts/shared/comment.contracts';
import { PostCommentSection } from '@/features/posts/ui/post-comment-section';
import { POST_COMMENTS_SECTION_ID } from '@/features/posts/ui/post-engagement-bars';

type PostFooterProps = {
  postId: number;
  postAuthorId: string;
  commentCount: number;
  initialComments?: PostCommentsResponse | null;
};

const PostFooter = ({ postId, postAuthorId, commentCount, initialComments }: PostFooterProps) => {
  return (
    <footer
      id={POST_COMMENTS_SECTION_ID}
      className="mt-10 scroll-mt-20 border-t border-border pt-6 pb-12 sm:pb-16"
    >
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
