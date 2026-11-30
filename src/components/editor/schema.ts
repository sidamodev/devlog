import { codeBlockOptions } from '@blocknote/code-block';
import { BlockNoteSchema, createCodeBlockSpec } from '@blocknote/core';

const baseCodeBlockSpec = createCodeBlockSpec(codeBlockOptions);
const originalCodeBlockRender = baseCodeBlockSpec.implementation.render;

const codeBlockSpec: typeof baseCodeBlockSpec = originalCodeBlockRender
  ? {
      ...baseCodeBlockSpec,
      implementation: {
        ...baseCodeBlockSpec.implementation,
        render(block, editor) {
          const view = originalCodeBlockRender.call(this, block, editor);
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
