'use client';

import { useTheme } from '@/providers/theme-provider';
import { syntaxHighlighter } from '@blocknote/code-block';
import { Block, filterSuggestionItems } from '@blocknote/core';
import { ko } from '@blocknote/core/locales';
import {
  getDefaultReactSlashMenuItems,
  SuggestionMenuController,
  useCreateBlockNote,
} from '@blocknote/react';
import { BlockNoteView } from '@blocknote/shadcn';
import '@blocknote/shadcn/style.css';
import { useCallback, useEffect, useMemo, type RefObject } from 'react';
import { editorPasteHandler } from './paste-handler';
import { editorSchema } from './schema';

const HIDDEN_SLASH_MENU_KEYS = [
  'audio',
  'video',
  'file',
  'toggle_heading',
  'toggle_heading_2',
  'toggle_heading_3',
  'heading_4',
  'heading_5',
  'heading_6',
] as const;

export type EditorCoreProps = {
  initialContent?: Block[];
  onChange?: (blocks: Block[]) => void;
  focusRef?: RefObject<(() => void) | null>;
};

const EditorCore = ({ initialContent, onChange, focusRef }: EditorCoreProps) => {
  const { resolvedTheme } = useTheme();
  const editor = useCreateBlockNote({
    dictionary: ko,
    schema: editorSchema,
    extensions: [syntaxHighlighter],
    initialContent:
      initialContent && initialContent.length > 0
        ? (initialContent as (typeof editorSchema.PartialBlock)[])
        : undefined,
    pasteHandler: editorPasteHandler,
    sideMenu: {
      hoverMargin: 64,
    },
  });

  useEffect(() => {
    if (!focusRef) return;
    focusRef.current = () => {
      editor.focus();
    };
    return () => {
      focusRef.current = null;
    };
  }, [editor, focusRef]);

  const hiddenSlashTitles = useMemo(
    () => new Set<string>(HIDDEN_SLASH_MENU_KEYS.map((key) => editor.dictionary.slash_menu[key].title)),
    [editor],
  );

  const getSlashMenuItems = useCallback(
    async (query: string) => {
      const items = getDefaultReactSlashMenuItems(editor)
        .filter((item) => !hiddenSlashTitles.has(item.title))
        .map((item) => ({
          ...item,
          size: 'small' as const,
        }));

      return filterSuggestionItems(items, query);
    },
    [editor, hiddenSlashTitles],
  );

  const handleChange = useCallback(() => {
    onChange?.(editor.document);
  }, [editor, onChange]);

  return (
    <BlockNoteView
      editor={editor}
      onChange={handleChange}
      theme={resolvedTheme === 'dark' ? 'dark' : 'light'}
      slashMenu={false}
    >
      <SuggestionMenuController triggerCharacter="/" getItems={getSlashMenuItems} />
    </BlockNoteView>
  );
};

export default EditorCore;
