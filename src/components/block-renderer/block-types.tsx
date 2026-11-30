// block-types.tsx
import { CodeBlock, CodeBlockFallback } from '@/components/code-block/code-block';
import { sanitizeMediaUrl } from '@/lib/safe-url';
import { cn } from '@/lib/utils';
import type { Block } from '@blocknote/core';
import Image from 'next/image';
import { Suspense } from 'react';
import type { BlockOf, CheckListGroup, ListGroup } from './block-renderer';
import { BlockRenderer } from './block-renderer';
import { getBlockStyleClassName, getFigureAlignmentClassName } from './block-styles';
import { hasInlineContent, InlineContent } from './inline-content';

function NestedChildren({ childrenBlocks }: { childrenBlocks?: Block[] }) {
  if (!childrenBlocks || childrenBlocks.length === 0) return null;
  return (
    <div className="mt-2 pl-4">
      <BlockRenderer blocks={childrenBlocks} />
    </div>
  );
}

// ============================================================
// List Blocks
// ============================================================
export function ListGroupBlock({ block }: { block: ListGroup }) {
  const isNumbered = block.listType === 'numberedListItem';
  const firstItem = block.items[0];
  const rawStart = isNumbered && firstItem?.type === 'numberedListItem' ? firstItem.props?.start : undefined;
  const start = typeof rawStart === 'number' && Number.isFinite(rawStart) ? rawStart : undefined;

  const listItems = block.items.map((item, index) => {
    const itemStyle = getBlockStyleClassName(item.props);
    return (
      <li key={item.id ?? `list-item-${index}`} className={itemStyle || undefined}>
        <InlineContent content={item.content} />
        {item.children && item.children.length > 0 && (
          <div className="mt-1">
            <BlockRenderer blocks={item.children} />
          </div>
        )}
      </li>
    );
  });

  if (isNumbered) {
    return <ol start={start}>{listItems}</ol>;
  }

  return <ul>{listItems}</ul>;
}

export function CheckListGroupBlock({ block }: { block: CheckListGroup }) {
  return (
    <ul className="not-prose my-4 list-none space-y-1.5 pl-0">
      {block.items.map((item, index) => (
        <li key={item.id ?? `check-item-${index}`}>
          <CheckListBlock block={item} />
        </li>
      ))}
    </ul>
  );
}

// ============================================================
// Text Blocks
// ============================================================
export function HeadingBlock({ block }: { block: BlockOf<'heading'> }) {
  const rawLevel = Math.min(Math.max(Number(block.props?.level ?? 1), 1), 6);
  // 게시글 제목(PostHeader)이 h1이므로 본문 헤딩은 h2~h6으로 한 단계 내려 문서 구조를 유지합니다.
  const level = Math.min(rawLevel + 1, 6);
  const Tag = `h${level}` as 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  const styleClassName = getBlockStyleClassName(block.props);

  if (block.props?.isToggleable) {
    return (
      <details className="group">
        <summary className="cursor-pointer">
          <Tag id={block.id} data-heading-level={rawLevel} className={cn('inline', styleClassName)}>
            <InlineContent content={block.content} />
          </Tag>
        </summary>
        <NestedChildren childrenBlocks={block.children} />
      </details>
    );
  }

  return (
    <>
      <Tag id={block.id} data-heading-level={rawLevel} className={styleClassName || undefined}>
        <InlineContent content={block.content} />
      </Tag>
      <NestedChildren childrenBlocks={block.children} />
    </>
  );
}

export function ParagraphBlock({ block }: { block: BlockOf<'paragraph'> }) {
  const isEmpty = !hasInlineContent(block.content);
  const styleClassName = getBlockStyleClassName(block.props);

  return (
    <>
      {isEmpty ? (
        <p aria-hidden="true" className={cn('min-h-[1.5em]', styleClassName)}>
          &nbsp;
        </p>
      ) : (
        <p className={styleClassName || undefined}>
          <InlineContent content={block.content} />
        </p>
      )}
      <NestedChildren childrenBlocks={block.children} />
    </>
  );
}

export function QuoteBlock({ block }: { block: BlockOf<'quote'> }) {
  const styleClassName = getBlockStyleClassName(block.props);

  return (
    <>
      <blockquote className={styleClassName || undefined}>
        <p>
          <InlineContent content={block.content} />
        </p>
      </blockquote>
      <NestedChildren childrenBlocks={block.children} />
    </>
  );
}

export function DividerBlock({}: { block: BlockOf<'divider'> }) {
  return <hr />;
}

// ============================================================
// Code Block
// ============================================================
export function CodeBlockRenderer({ block }: { block: BlockOf<'codeBlock'> }) {
  const code = Array.isArray(block.content)
    ? block.content.map((item) => (item.type === 'text' ? item.text : '')).join('')
    : '';

  return (
    <>
      <Suspense fallback={<CodeBlockFallback code={code} language={block.props?.language} />}>
        <CodeBlock code={code} language={block.props?.language} />
      </Suspense>
      <NestedChildren childrenBlocks={block.children} />
    </>
  );
}

// ============================================================
// Interactive Blocks
// ============================================================
export function CheckListBlock({ block }: { block: BlockOf<'checkListItem'> }) {
  const checked = block.props?.checked ?? false;
  const styleClassName = getBlockStyleClassName(block.props);

  return (
    <div className="flex items-start gap-2.5">
      <input
        type="checkbox"
        checked={checked}
        disabled
        aria-label={checked ? '완료된 항목' : '미완료 항목'}
        className="mt-1.5 size-4 shrink-0 accent-primary"
      />
      <div className={cn('flex-1 leading-relaxed', checked && 'line-through text-muted-foreground', styleClassName)}>
        <InlineContent content={block.content} />
        {block.children && block.children.length > 0 && (
          <div className="mt-1.5">
            <BlockRenderer blocks={block.children} />
          </div>
        )}
      </div>
    </div>
  );
}

export function ToggleListBlock({ block }: { block: BlockOf<'toggleListItem'> }) {
  const styleClassName = getBlockStyleClassName(block.props);

  return (
    <details className={styleClassName || undefined}>
      <summary className="cursor-pointer font-medium">
        <InlineContent content={block.content} />
      </summary>
      {block.children && block.children.length > 0 && (
        <div className="mt-1 pl-4">
          <BlockRenderer blocks={block.children} />
        </div>
      )}
    </details>
  );
}

// ============================================================
// Table Block
// ============================================================
type TableRow = NonNullable<BlockOf<'table'>['content']>['rows'][number];

function TableRowView({
  row,
  rowIndex,
  isHeaderRow,
  headerCols,
}: {
  row: TableRow;
  rowIndex: number;
  isHeaderRow: boolean;
  headerCols: number;
}) {
  return (
    <tr>
      {(row.cells ?? []).map((cell, cellIndex) => {
        const isHeader = isHeaderRow || cellIndex < headerCols;
        const Tag = isHeader ? 'th' : 'td';
        const isCellObject = !Array.isArray(cell);
        const cellContent = isCellObject ? cell.content : cell;
        const cellProps = isCellObject ? cell.props : undefined;
        const colSpan = cellProps?.colspan && cellProps.colspan > 1 ? cellProps.colspan : undefined;
        const rowSpan = cellProps?.rowspan && cellProps.rowspan > 1 ? cellProps.rowspan : undefined;
        const cellStyle = getBlockStyleClassName(cellProps);

        return (
          <Tag
            key={`cell-${rowIndex}-${cellIndex}`}
            colSpan={colSpan}
            rowSpan={rowSpan}
            className={cn(
              'border border-border p-2 text-left align-top',
              isHeader && 'bg-muted/50 font-semibold',
              cellStyle,
            )}
          >
            <InlineContent content={cellContent} />
          </Tag>
        );
      })}
    </tr>
  );
}

export function TableBlock({ block }: { block: BlockOf<'table'> }) {
  const tableContent = block.content;
  const rows = Array.isArray(tableContent?.rows) ? tableContent.rows : [];
  const headerRows = Math.min(Math.max(0, tableContent?.headerRows ?? 0), rows.length);
  const headerCols = Math.max(0, tableContent?.headerCols ?? 0);

  if (rows.length === 0) {
    return null;
  }

  const headRows = rows.slice(0, headerRows);
  const bodyRows = rows.slice(headerRows);

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse border border-border text-sm">
        {headRows.length > 0 && (
          <thead>
            {headRows.map((row, rowIndex) => (
              <TableRowView
                key={`head-row-${rowIndex}`}
                row={row}
                rowIndex={rowIndex}
                isHeaderRow
                headerCols={headerCols}
              />
            ))}
          </thead>
        )}
        {bodyRows.length > 0 && (
          <tbody>
            {bodyRows.map((row, index) => {
              const rowIndex = headerRows + index;
              return (
                <TableRowView
                  key={`body-row-${rowIndex}`}
                  row={row}
                  rowIndex={rowIndex}
                  isHeaderRow={false}
                  headerCols={headerCols}
                />
              );
            })}
          </tbody>
        )}
      </table>
    </div>
  );
}

// ============================================================
// Media Blocks
// ============================================================
const DEFAULT_IMAGE_WIDTH = 1024;

export function ImageBlock({ block }: { block: BlockOf<'image'> }) {
  const url = sanitizeMediaUrl(block.props?.url);
  if (!url) return null;

  const caption = block.props?.caption;
  const width = block.props?.previewWidth ?? DEFAULT_IMAGE_WIDTH;
  const alignClassName = getFigureAlignmentClassName(block.props?.textAlignment);

  return (
    <>
      <figure className={cn('flex max-w-full flex-col', alignClassName)}>
        <Image
          src={url}
          alt={caption || 'Post image'}
          className="h-auto max-w-full object-contain"
          loading="lazy"
          width={0}
          height={0}
          sizes="100vw"
          style={{ width: 'auto', maxWidth: `min(100%, ${width}px)`, height: 'auto' }}
          unoptimized
        />
        {caption && <figcaption className="text-center text-sm">{caption}</figcaption>}
      </figure>
      <NestedChildren childrenBlocks={block.children} />
    </>
  );
}

export function AudioBlock({ block }: { block: BlockOf<'audio'> }) {
  const url = sanitizeMediaUrl(block.props?.url);
  if (!url) return null;

  const caption = block.props?.caption;
  const showPreview = block.props?.showPreview ?? true;

  return (
    <figure>
      {showPreview && <audio controls src={url} className="w-full" preload="metadata" />}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="break-all text-primary underline underline-offset-4 hover:text-primary/80"
      >
        {caption || 'Open audio'}
      </a>
    </figure>
  );
}

export function VideoBlock({ block }: { block: BlockOf<'video'> }) {
  const url = sanitizeMediaUrl(block.props?.url);
  if (!url) return null;

  const caption = block.props?.caption;
  const showPreview = block.props?.showPreview ?? true;

  return (
    <figure>
      {showPreview && <video controls src={url} className="w-full" preload="metadata" />}
      {caption && <figcaption className="text-center text-sm">{caption}</figcaption>}
    </figure>
  );
}

export function FileBlock({ block }: { block: BlockOf<'file'> }) {
  const url = sanitizeMediaUrl(block.props?.url);
  if (!url) return null;

  const name = block.props?.name || 'Download file';
  const caption = block.props?.caption;

  return (
    <figure>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="break-all text-primary underline underline-offset-4 hover:text-primary/80"
      >
        {name}
      </a>
      {caption && <figcaption className="text-center text-sm">{caption}</figcaption>}
    </figure>
  );
}
