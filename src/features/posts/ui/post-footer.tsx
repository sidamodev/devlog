import { PostActionBar } from '@/features/posts/ui/post-action-bar';

type PostFooterProps = {
  postId: number;
  likeCount: number;
  commentCount: number;
  bookmarkCount: number;
};

const PostFooter = ({ postId, likeCount, commentCount, bookmarkCount }: PostFooterProps) => {
  return (
    <footer id="comments" className="mt-8 border-t border-border pt-4">
      <PostActionBar
        postId={postId}
        likeCount={likeCount}
        commentCount={commentCount}
        bookmarkCount={bookmarkCount}
        size="md"
      />
    </footer>
  );
};
export default PostFooter;
