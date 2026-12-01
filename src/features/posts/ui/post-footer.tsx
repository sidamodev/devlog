import { POST_COMMENTS_SECTION_ID } from '@/features/posts/ui/post-engagement-bars';
import type { ReactNode } from 'react';

type PostFooterProps = {
  children: ReactNode;
};

const PostFooter = ({ children }: PostFooterProps) => {
  return (
    <footer
      id={POST_COMMENTS_SECTION_ID}
      className="mt-10 scroll-mt-18 border-t border-border pt-6 pb-12 sm:pb-16"
    >
      {children}
    </footer>
  );
};

export default PostFooter;
