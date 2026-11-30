import { transformerRemoveLineBreak } from '@shikijs/transformers';
import { cacheLife } from 'next/cache';
import { bundledLanguages, codeToHtml, type BundledLanguage, type ShikiTransformer } from 'shiki';
import { CopyButton } from './copy-button';

interface HighlightedCodeProps {
  code: string;
  language?: string;
}

const lineNumberTransformer: ShikiTransformer = {
  name: 'line-numbers',
  pre(node) {
    this.addClassToHast(node, 'has-line-numbers');
  },
  line(node, line) {
    this.addClassToHast(node, 'code-line');
    node.properties['data-line'] = line; // 1부터 시작
  },
};

const resolveShikiLang = (language?: string): BundledLanguage | 'text' => {
  const normalized = language?.trim().toLowerCase();
  if (normalized && normalized in bundledLanguages) {
    return normalized as BundledLanguage;
  }
  return 'text';
};

async function highlightCode(trimmedCode: string, resolvedLang: BundledLanguage | 'text'): Promise<string> {
  'use cache';
  cacheLife('max');

  const options = {
    themes: {
      light: 'github-light',
      dark: 'github-dark-dimmed',
    },
    defaultColor: 'light' as const,
    transformers: [transformerRemoveLineBreak(), lineNumberTransformer],
  };

  try {
    return await codeToHtml(trimmedCode, { ...options, lang: resolvedLang });
  } catch {
    return await codeToHtml(trimmedCode, { ...options, lang: 'text' });
  }
}

export function CodeBlockFallback({ code }: { code: string }) {
  return (
    <div className="not-prose code-block font-mono relative my-8 overflow-hidden rounded-sm border border-zinc-200 bg-zinc-50 dark:border-zinc-700 dark:bg-[#22272e]">
      <CopyButton className="absolute right-2 top-2 z-1" code={code} />
      <div className="code-scroll-area overflow-x-auto px-4 py-2 text-xs sm:text-sm text-foreground/85">
        <pre className="m-0 bg-transparent p-0">
          <code className="block min-w-max whitespace-pre">{code.trimEnd()}</code>
        </pre>
      </div>
    </div>
  );
}

export async function CodeBlock({ code, language = 'text' }: HighlightedCodeProps) {
  const html = await highlightCode(code.trimEnd(), resolveShikiLang(language));

  return (
    <div className="not-prose code-block font-mono relative my-8 overflow-hidden rounded-sm border border-zinc-200 bg-zinc-50 dark:border-zinc-700 dark:bg-[#22272e]">
      <CopyButton className="absolute right-2 top-2 z-1" code={code} />
      <div
        className="code-scroll-area overflow-x-auto py-2 text-xs sm:text-sm"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
