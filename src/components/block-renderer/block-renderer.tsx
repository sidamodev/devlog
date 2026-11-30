// block-renderer.tsx
import type { Block } from '@blocknote/core';
import React from 'react';
import {
  AudioBlock,
  CheckListBlock,
  CheckListGroupBlock,
  CodeBlockRenderer,
  DividerBlock,
  FileBlock,
  HeadingBlock,
  ImageBlock,
  ListGroupBlock,
  ParagraphBlock,
  QuoteBlock,
  TableBlock,
  ToggleListBlock,
  VideoBlock,
} from './block-types';

export type BlockType = Block['type'];
export type BlockOf<T extends BlockType> = Extract<Block, { type: T }>;

export type ListGroup = {
  type: 'list-group';
  listType: 'bulletListItem' | 'numberedListItem';
  items: Array<BlockOf<'bulletListItem'> | BlockOf<'numberedListItem'>>;
};

export type CheckListGroup = {
  type: 'check-list-group';
  items: Array<BlockOf<'checkListItem'>>;
};

export type GroupedBlock = Block | ListGroup | CheckListGroup;

interface BlockRendererProps {
  blocks: Block[];
}

type RendererMap = {
  [K in BlockType]?: React.ComponentType<{ block: BlockOf<K> }>;
};

const BLOCK_RENDERERS = {
  heading: HeadingBlock,
  paragraph: ParagraphBlock,
  divider: DividerBlock,
  quote: QuoteBlock,
  codeBlock: CodeBlockRenderer,
  checkListItem: CheckListBlock,
  toggleListItem: ToggleListBlock,
  table: TableBlock,
  image: ImageBlock,
  audio: AudioBlock,
  video: VideoBlock,
  file: FileBlock,
} satisfies RendererMap;

const hasRenderer = (type: BlockType): type is keyof typeof BLOCK_RENDERERS => type in BLOCK_RENDERERS;

export function groupBlocks(blocks: Block[]): GroupedBlock[] {
  const result: GroupedBlock[] = [];
  let i = 0;

  while (i < blocks.length) {
    const block = blocks[i];

    if (block.type === 'bulletListItem' || block.type === 'numberedListItem') {
      const listType = block.type;
      const listItems: ListGroup['items'] = [];

      while (i < blocks.length && blocks[i].type === listType) {
        listItems.push(blocks[i] as BlockOf<'bulletListItem'> | BlockOf<'numberedListItem'>);
        i++;
      }

      result.push({
        type: 'list-group',
        listType,
        items: listItems,
      });
    } else if (block.type === 'checkListItem') {
      const checkItems: CheckListGroup['items'] = [];

      while (i < blocks.length && blocks[i].type === 'checkListItem') {
        checkItems.push(blocks[i] as BlockOf<'checkListItem'>);
        i++;
      }

      result.push({
        type: 'check-list-group',
        items: checkItems,
      });
    } else {
      result.push(block);
      i++;
    }
  }

  return result;
}

export function BlockRenderer({ blocks }: BlockRendererProps) {
  const groupedBlocks = groupBlocks(blocks);

  return (
    <div data-devlog-content="" className="space-y-4">
      {groupedBlocks.map((block, index) => {
        const key = 'id' in block && block.id ? block.id : `block-${index}`;
        return <BlockSelector key={key} block={block} />;
      })}
    </div>
  );
}

function BlockSelector({ block }: { block: GroupedBlock }) {
  if ('type' in block && block.type === 'list-group') {
    return <ListGroupBlock block={block} />;
  }

  if ('type' in block && block.type === 'check-list-group') {
    return <CheckListGroupBlock block={block} />;
  }

  const standardBlock = block as Block;
  if (!hasRenderer(standardBlock.type)) {
    if (process.env.NODE_ENV === 'development') {
      console.warn(`Unknown block type: ${standardBlock.type}`);
    }

    return null;
  }

  const BlockComponent = BLOCK_RENDERERS[standardBlock.type];

  const TypedBlockComponent = BlockComponent as React.ComponentType<{ block: typeof standardBlock }>;
  return <TypedBlockComponent block={standardBlock} />;
}
