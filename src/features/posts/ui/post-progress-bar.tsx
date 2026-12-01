'use client';

import useReadingProgress from '@/hooks/useReadingProgress';

export default function PostProgressBar() {
  const progress = useReadingProgress();

  return (
    <div className="fixed top-16 left-0 z-10 w-full h-px">
      <div
        className="h-full bg-foreground transition-[width] duration-100 motion-reduce:transition-none"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}