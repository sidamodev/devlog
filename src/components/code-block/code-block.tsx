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
    if (this.options.lang) {
      node.properties['data-language'] = this.options.lang;
    }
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

const LANGUAGE_LABELS: Record<string, string> = {
  text: 'text',
  plaintext: 'text',
  txt: 'text',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  tsx: 'TSX',
  js: 'JavaScript',
  javascript: 'JavaScript',
  jsx: 'JSX',
  html: 'HTML',
  css: 'CSS',
  scss: 'SCSS',
  json: 'JSON',
  yaml: 'YAML',
  yml: 'YAML',
  md: 'Markdown',
  markdown: 'Markdown',
  bash: 'Bash',
  sh: 'Shell',
  shell: 'Shell',
  zsh: 'Zsh',
  sql: 'SQL',
  prisma: 'Prisma',
  python: 'Python',
  py: 'Python',
  go: 'Go',
  rust: 'Rust',
  rs: 'Rust',
  java: 'Java',
  kotlin: 'Kotlin',
  swift: 'Swift',
  c: 'C',
  cpp: 'C++',
  csharp: 'C#',
  dockerfile: 'Dockerfile',
  docker: 'Dockerfile',
  graphql: 'GraphQL',
  diff: 'Diff',
};

const formatLanguageLabel = (lang: string): string => LANGUAGE_LABELS[lang] ?? lang;

function CodeBlockHeader({ language, code }: { language: string; code: string }) {
  return (
    <div
      data-code-copy-button=""
      className="flex items-center justify-between gap-2 border-b border-border/60 bg-muted/40 px-4 py-1.5"
    >
      <span className="select-none truncate font-mono text-[11px] font-medium tracking-wide text-muted-foreground">
        {formatLanguageLabel(language)}
      </span>
      <CopyButton code={code} />
    </div>
  );
}

export function CodeBlockFallback({ code, language = 'text' }: { code: string; language?: string }) {
  const resolvedLang = resolveShikiLang(language);

  return (
    <div
      data-language={resolvedLang}
      className="not-prose code-block font-mono relative my-8 overflow-hidden rounded-lg border border-border/70 bg-card shadow-2xs"
    >
      <CodeBlockHeader language={resolvedLang} code={code} />
      <div className="code-scroll-area overflow-x-auto px-4 py-3.5 text-[13px] leading-relaxed text-foreground/85 sm:text-sm">
        <pre data-language={resolvedLang} className="m-0 bg-transparent p-0">
          <code className="block min-w-max whitespace-pre">{code.trimEnd()}</code>
        </pre>
      </div>
    </div>
  );
}

export async function CodeBlock({ code, language = 'text' }: HighlightedCodeProps) {
  const resolvedLang = resolveShikiLang(language);
  const html = await highlightCode(code.trimEnd(), resolvedLang);

  return (
    <div
      data-language={resolvedLang}
      className="not-prose code-block font-mono relative my-8 overflow-hidden rounded-lg border border-border/70 bg-card shadow-2xs"
    >
      <CodeBlockHeader language={resolvedLang} code={code} />
      <div
        className="code-scroll-area overflow-x-auto py-3.5 text-[13px] leading-relaxed sm:text-sm"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
