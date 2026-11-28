'use client';

import type { EditorCoreProps } from './core';
import dynamic from 'next/dynamic';

const EditorLoading = () => (
  <div className="flex flex-col gap-3 py-2" aria-label="에디터 불러오는 중">
    <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
    <div className="h-5 w-full animate-pulse rounded bg-muted" />
    <div className="h-5 w-4/5 animate-pulse rounded bg-muted" />
  </div>
);

const Editor = dynamic<EditorCoreProps>(() => import('./core'), {
  ssr: false,
  loading: EditorLoading,
});

export default Editor;
