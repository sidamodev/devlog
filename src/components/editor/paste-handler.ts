import { codeBlockOptions } from '@blocknote/code-block';
import type { EditorInstance } from './schema';

type PasteHandlerContext = {
  event: ClipboardEvent;
  editor: EditorInstance;
  defaultPasteHandler: (context?: {
    prioritizeMarkdownOverHTML?: boolean;
    plainTextAsMarkdown?: boolean;
  }) => boolean | undefined;
};

const ZERO_WIDTH_REGEX = /[\u200B-\u200D\uFEFF]/g;
const NBSP_REGEX = /\u00A0/g;
const OPENING_FENCE_REGEX = /^([ \t]*)(`{3,}|~{3,})([^\n]*)$/;

const cleanFenceLine = (line: string): string =>
  line.replace(ZERO_WIDTH_REGEX, '').replace(NBSP_REGEX, ' ');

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

const stripCommonIndent = (lines: string[], indent: string): string[] => {
  if (!indent) return lines;
  return lines.map((line) => (line.startsWith(indent) ? line.slice(indent.length) : line));
};

export type NormalizedMarkdownResult = {
  markdown: string;
  hasFencedCodeBlock: boolean;
  singleCodeBlock?: {
    language: string;
    code: string;
  };
};

/**
 * 클립보드 마크다운 텍스트의 코드블럭 펜스를 BlockNote가 안정적으로 파싱할 수 있는 형태로 정규화합니다.
 * - CRLF(\r\n) / CR(\r) → LF(\n) 통일
 * - 제로폭 문자(\u200B, \uFEFF) 및 NBSP(\u00A0) 정리
 * - 들여쓰기된 펜스(4칸 이상 포함)를 0열로 정규화하고 본문 공통 들여쓰기 제거
 * - 언어 별칭(ts, js, bash 등) 및 info-string 메타데이터를 지원 언어 키로 정규화
 */
export const normalizeMarkdownFences = (rawText: string): NormalizedMarkdownResult => {
  const normalizedNewlines = rawText.replace(/\r\n?/g, '\n');
  const lines = normalizedNewlines.split('\n');
  const output: string[] = [];

  let hasFencedCodeBlock = false;
  let fencedBlockCount = 0;
  let hasNonEmptyOutsideFence = false;
  let lastCodeBlock: { language: string; code: string } | undefined;

  let i = 0;
  while (i < lines.length) {
    const cleanedLine = cleanFenceLine(lines[i]);
    const openMatch = cleanedLine.match(OPENING_FENCE_REGEX);

    if (openMatch) {
      const indent = openMatch[1];
      const fence = openMatch[2];
      const fenceChar = fence[0];
      const fenceLen = fence.length;
      const rawInfo = openMatch[3].trim();

      // CommonMark: 백틱 펜스의 info string에는 백틱이 포함될 수 없음 (인라인 ```code``` 오인 방지)
      const isValidInfo = fenceChar !== '`' || !rawInfo.includes('`');

      if (isValidInfo) {
        const closeRegex = new RegExp(`^[ \\t]*${fenceChar}{${fenceLen},}[ \\t]*$`);
        let closeIdx = -1;

        for (let j = i + 1; j < lines.length; j++) {
          if (closeRegex.test(cleanFenceLine(lines[j]))) {
            closeIdx = j;
            break;
          }
        }

        if (closeIdx !== -1) {
          const language = resolveSupportedLanguage(rawInfo);
          const bodyLines = stripCommonIndent(lines.slice(i + 1, closeIdx), indent);
          const code = bodyLines.join('\n');

          output.push(`${fence}${language}`);
          output.push(...bodyLines);
          output.push(fence);

          hasFencedCodeBlock = true;
          fencedBlockCount += 1;
          lastCodeBlock = { language, code };
          i = closeIdx + 1;
          continue;
        }
      }
    }

    if (cleanedLine.trim().length > 0) {
      hasNonEmptyOutsideFence = true;
    }
    output.push(lines[i]);
    i += 1;
  }

  return {
    markdown: output.join('\n'),
    hasFencedCodeBlock,
    singleCodeBlock:
      fencedBlockCount === 1 && !hasNonEmptyOutsideFence ? lastCodeBlock : undefined,
  };
};

const extractLanguageFromElement = (el: Element | null): string | null => {
  if (!el) return null;

  const attrLang =
    el.getAttribute('data-language') ||
    el.getAttribute('data-lang') ||
    el.getAttribute('data-code-language');
  if (attrLang) return attrLang;

  const classAttr = el.getAttribute('class') ?? '';
  const classMatch = classAttr.match(/(?:^|\s)(?:language-|lang-|highlight-source-)([^\s]+)/i);
  if (classMatch?.[1]) {
    return classMatch[1];
  }

  return null;
};

const extractCodeText = (element: Element): string => {
  const clone = element.cloneNode(true) as HTMLElement;

  clone.querySelectorAll('br').forEach((br) => {
    br.replaceWith('\n');
  });

  // Shiki/Prism 등 줄 단위 래퍼(.line, .code-line, div) 사이에 개행이 빠진 경우 복원
  const lineWrappers = Array.from(clone.querySelectorAll(':scope > .line, :scope > .code-line, :scope > div'));
  if (lineWrappers.length > 1) {
    for (let i = 0; i < lineWrappers.length - 1; i++) {
      const current = lineWrappers[i];
      const nextSibling = current.nextSibling;
      const hasNewlineAfter =
        nextSibling?.nodeType === Node.TEXT_NODE && (nextSibling.nodeValue ?? '').includes('\n');
      if (!hasNewlineAfter) {
        current.after('\n');
      }
    }
  }

  return (clone.textContent ?? '').replace(/\r\n?/g, '\n').replace(/\n$/, '');
};

/**
 * 외부 사이트(ChatGPT, Claude, Velog, GitHub, Shiki 등) 및 devlog 상세 페이지에서 복사된 HTML을
 * BlockNote가 원본 구조(코드블럭 언어·헤딩 레벨·인용구·문단 간격) 그대로 파싱할 수 있도록 정규화합니다.
 */
export const normalizePastedHtml = (html: string): { html: string; modified: boolean } => {
  const hasCodeBlock = /<pre[\s>]/i.test(html);
  const hasDevlogMarkup =
    html.includes('data-heading-level') ||
    html.includes('data-devlog-content') ||
    html.includes('data-code-copy-button') ||
    html.includes('code-block');

  if (!hasCodeBlock && !hasDevlogMarkup) {
    return { html, modified: false };
  }

  const doc = new DOMParser().parseFromString(html, 'text/html');
  let modified = false;

  // 1. 코드 복사 버튼 등 UI 크롬 제거
  const copyButtons = Array.from(doc.body.querySelectorAll('[data-code-copy-button]'));
  for (const button of copyButtons) {
    button.remove();
    modified = true;
  }

  // 2. 코드블럭(<pre> 및 .code-block 래퍼) 정규화
  const preElements = Array.from(doc.body.querySelectorAll('pre'));
  for (const pre of preElements) {
    if (!pre.isConnected) continue;

    const codeEl = pre.querySelector('code');
    const codeBlockWrapper = pre.closest('.code-block');
    const singlePreWrapper =
      codeBlockWrapper && codeBlockWrapper.querySelectorAll('pre').length === 1 ? codeBlockWrapper : null;

    const rawLanguage =
      extractLanguageFromElement(codeEl) ??
      extractLanguageFromElement(pre) ??
      extractLanguageFromElement(singlePreWrapper) ??
      extractLanguageFromElement(pre.closest('[data-language], [data-lang], [class*="highlight-source-"]'));

    const language = resolveSupportedLanguage(rawLanguage);
    const codeText = extractCodeText(codeEl ?? pre);

    const normalizedPre = doc.createElement('pre');
    const normalizedCode = doc.createElement('code');
    normalizedCode.setAttribute('data-language', language);
    normalizedCode.textContent = codeText;
    normalizedPre.appendChild(normalizedCode);

    (singlePreWrapper ?? pre).replaceWith(normalizedPre);
    modified = true;
  }

  // 3. devlog 상세 페이지에서 h2~h6로 시프트된 헤딩을 원본 level(data-heading-level)로 복원
  const shiftedHeadings = Array.from(doc.body.querySelectorAll('h1[data-heading-level], h2[data-heading-level], h3[data-heading-level], h4[data-heading-level], h5[data-heading-level], h6[data-heading-level]'));
  for (const heading of shiftedHeadings) {
    const rawLevel = Number(heading.getAttribute('data-heading-level'));
    if (!Number.isInteger(rawLevel) || rawLevel < 1 || rawLevel > 6) continue;

    const restored = doc.createElement(`h${rawLevel}`);
    while (heading.firstChild) {
      restored.appendChild(heading.firstChild);
    }
    heading.replaceWith(restored);
    modified = true;
  }

  // 4. devlog 상세 페이지 본문 복사 시 브라우저가 주입한 계산된 style 및 중첩 구조 정리
  if (hasDevlogMarkup) {
    const blockquotes = Array.from(doc.body.querySelectorAll('blockquote'));
    for (const blockquote of blockquotes) {
      const elementChildren = Array.from(blockquote.children);
      const hasOnlySingleParagraph =
        elementChildren.length === 1 &&
        elementChildren[0].tagName === 'P' &&
        Array.from(blockquote.childNodes).every(
          (node) => node === elementChildren[0] || (node.nodeType === Node.TEXT_NODE && !(node.nodeValue ?? '').trim()),
        );

      if (hasOnlySingleParagraph) {
        const innerP = elementChildren[0];
        while (innerP.firstChild) {
          blockquote.insertBefore(innerP.firstChild, innerP);
        }
        innerP.remove();
        modified = true;
      }
    }

    const emptySpacerParagraphs = Array.from(doc.body.querySelectorAll('p[aria-hidden="true"]'));
    for (const p of emptySpacerParagraphs) {
      if ((p.textContent ?? '').replace(/\u00A0/g, '').trim() === '') {
        p.textContent = '';
        p.removeAttribute('aria-hidden');
        modified = true;
      }
    }

    const styledBlocks = Array.from(
      doc.body.querySelectorAll(
        'p[style], h1[style], h2[style], h3[style], h4[style], h5[style], h6[style], blockquote[style], ul[style], ol[style], li[style], span[style]',
      ),
    );
    for (const el of styledBlocks) {
      el.removeAttribute('style');
      modified = true;
    }
  }

  return { html: doc.body.innerHTML, modified };
};

const isCursorInsideCodeBlock = (editor: EditorInstance): boolean => {
  try {
    return Boolean(
      editor.transact(
        (tr) => tr.selection.$from.parent.type.spec.code && tr.selection.$to.parent.type.spec.code,
      ),
    );
  } catch {
    return false;
  }
};

export const editorPasteHandler = ({ event, editor, defaultPasteHandler }: PasteHandlerContext) => {
  const clipboardData = event.clipboardData;
  if (!clipboardData) {
    return defaultPasteHandler();
  }

  const types = Array.from(clipboardData.types);

  // BlockNote 내부 복사나 파일 붙여넣기는 기본 핸들러 유지
  if (types.includes('blocknote/html') || types.includes('Files')) {
    return defaultPasteHandler();
  }

  // VS Code 복사 시 지원 언어 키로 정규화 (예: typescriptreact → tsx)
  if (types.includes('vscode-editor-data')) {
    const plainText = clipboardData.getData('text/plain');
    if (plainText && !isCursorInsideCodeBlock(editor)) {
      try {
        const meta = JSON.parse(clipboardData.getData('vscode-editor-data')) as { mode?: string };
        if (meta?.mode) {
          const language = resolveSupportedLanguage(meta.mode);
          const escaped = plainText
            .replace(/\r\n?/g, '\n')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
          editor.pasteHTML(`<pre><code data-language="${language}">${escaped}</code></pre>`);
          return true;
        }
      } catch {
        // fallback to default handler
      }
    }
    return defaultPasteHandler();
  }

  const markdownData = types.includes('text/markdown') ? clipboardData.getData('text/markdown') : '';
  const plainText = clipboardData.getData('text/plain') ?? '';
  const sourceMarkdown = markdownData || plainText;

  // 커서가 이미 코드블럭 내부인 경우
  if (isCursorInsideCodeBlock(editor)) {
    if (sourceMarkdown) {
      const normalized = normalizeMarkdownFences(sourceMarkdown);
      if (normalized.singleCodeBlock) {
        const { block } = editor.getTextCursorPosition();
        const isCurrentBlockEmpty =
          block.type === 'codeBlock' &&
          (!Array.isArray(block.content) ||
            block.content.every((item) => item.type === 'text' && item.text.length === 0));

        if (isCurrentBlockEmpty) {
          editor.updateBlock(block, {
            type: 'codeBlock',
            props: { language: normalized.singleCodeBlock.language },
            content: normalized.singleCodeBlock.code,
          });
          return true;
        }
      }
    }
    return defaultPasteHandler();
  }

  // 마크다운 펜스 코드블럭(``` / ~~~)이 포함된 경우 정규화 후 마크다운 파싱 우선 적용
  if (sourceMarkdown) {
    const normalized = normalizeMarkdownFences(sourceMarkdown);
    if (normalized.hasFencedCodeBlock) {
      editor.pasteMarkdown(normalized.markdown);
      return true;
    }
  }

  // 외부 사이트 및 devlog 상세 페이지에서 복사한 HTML 정규화
  if (types.includes('text/html')) {
    const rawHtml = clipboardData.getData('text/html');
    if (rawHtml) {
      const normalizedHtml = normalizePastedHtml(rawHtml);
      if (normalizedHtml.modified) {
        editor.pasteHTML(normalizedHtml.html);
        return true;
      }
    }
  }

  return defaultPasteHandler();
};
