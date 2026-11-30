import { codeBlockOptions } from '@blocknote/code-block';
import { BlockNoteSchema, createCodeBlockSpec } from '@blocknote/core';

/**
 * 코드블럭 언어 문자열(별칭, 대소문자, info-string 메타데이터 포함)을
 * `@blocknote/code-block`이 지원하는 언어 키로 정규화합니다.
 */
export const resolveSupportedLanguage = (raw?: string | null): string => {
  const supported = codeBlockOptions.supportedLanguages ?? {};
  const fallback = 'text' in supported ? 'text' : (codeBlockOptions.defaultLanguage ?? 'text');
  if (!raw) return fallback;

  const firstToken = raw
    .trim()
    .split(/[\s{:]/)[0]
    ?.replace(/^(?:language-|lang-|highlight-source-)/i, '')
    .toLowerCase();

  if (!firstToken) return fallback;

  if (firstToken in supported) {
    return firstToken;
  }

  for (const [key, spec] of Object.entries(supported)) {
    if (key.toLowerCase() === firstToken) {
      return key;
    }
    if (spec.aliases?.some((alias) => alias.toLowerCase() === firstToken)) {
      return key;
    }
  }

  return fallback;
};

const baseCodeBlockSpec = createCodeBlockSpec(codeBlockOptions);
const originalCodeBlockRender = baseCodeBlockSpec.implementation.render;

const codeBlockSpec: typeof baseCodeBlockSpec = originalCodeBlockRender
  ? {
      ...baseCodeBlockSpec,
      implementation: {
        ...baseCodeBlockSpec.implementation,
        render(block, editor) {
          // 미지원 언어(예: ```go, ```prisma)나 별칭이 들어와도 BlockNote가 throw하지 않도록 보정
          const safeLanguage = resolveSupportedLanguage(block.props.language);
          const safeBlock =
            safeLanguage === block.props.language
              ? block
              : {
                  ...block,
                  props: {
                    ...block.props,
                    language: safeLanguage,
                  },
                };

          const view = originalCodeBlockRender.call(this, safeBlock, editor);
          const selectWrapper =
            view.dom instanceof HTMLElement
              ? view.dom.querySelector(':scope > div[contenteditable="false"]')
              : null;

          if (selectWrapper) {
            const nodeView = view as typeof view & { stopEvent?: (event: Event) => boolean };
            const originalStopEvent = nodeView.stopEvent?.bind(nodeView);

            // BlockNote 0.57의 codeBlock NodeView는 stopEvent가 없어 mousedown 시
            // ProseMirror가 event.preventDefault()를 호출하며 네이티브 <select>가 열리지 않는다.
            nodeView.stopEvent = (event: Event) => {
              const target = event.target;
              if (target instanceof Node && selectWrapper.contains(target)) {
                return true;
              }
              return originalStopEvent ? originalStopEvent(event) : false;
            };
          }

          return view;
        },
      },
    }
  : baseCodeBlockSpec;

export const editorSchema = BlockNoteSchema.create().extend({
  blockSpecs: {
    codeBlock: codeBlockSpec,
  },
});

export type EditorInstance = typeof editorSchema.BlockNoteEditor;
