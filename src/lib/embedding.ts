import 'server-only';

export const EMBEDDING_DIMENSIONS = 768;
const MAX_EMBEDDING_INPUT_CHARS = 6000;
const EMBEDDING_TIMEOUT_MS = 4000;

export type EmbeddingProvider = 'gemini' | 'openai';
export type EmbeddingTask = 'document' | 'query';

export const getEmbeddingProvider = (): EmbeddingProvider | null => {
  if (process.env.GEMINI_API_KEY?.trim()) return 'gemini';
  if (process.env.OPENAI_API_KEY?.trim()) return 'openai';
  return null;
};

export const isEmbeddingEnabled = (): boolean => getEmbeddingProvider() !== null;

export const buildPostEmbeddingText = (input: {
  title: string;
  description?: string | null;
  tags?: string[];
  plainText: string;
}): string => {
  const tagsLine = input.tags && input.tags.length > 0 ? input.tags.join(', ') : null;
  const parts = [input.title.trim(), tagsLine, input.description?.trim(), input.plainText.trim()].filter(
    (part): part is string => Boolean(part && part.length > 0),
  );
  return parts.join('\n\n').slice(0, MAX_EMBEDDING_INPUT_CHARS);
};

export const toPgVectorLiteral = (values: number[]): string => {
  if (values.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(`Expected ${EMBEDDING_DIMENSIONS}-dimensional vector, got ${values.length}`);
  }
  const normalized = values.map((v) => {
    if (!Number.isFinite(v)) {
      throw new Error('Vector contains non-finite number');
    }
    return Number(v.toFixed(6));
  });
  return `[${normalized.join(',')}]`;
};

const fetchGeminiEmbedding = async (text: string, task: EmbeddingTask): Promise<number[] | null> => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const response = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        content: {
          parts: [{ text }],
        },
        taskType: task === 'query' ? 'RETRIEVAL_QUERY' : 'RETRIEVAL_DOCUMENT',
        outputDimensionality: EMBEDDING_DIMENSIONS,
      }),
      signal: AbortSignal.timeout(EMBEDDING_TIMEOUT_MS),
    },
  );

  if (!response.ok) return null;

  const json = (await response.json()) as { embedding?: { values?: unknown } };
  const values = json.embedding?.values;
  if (!Array.isArray(values) || values.length !== EMBEDDING_DIMENSIONS) return null;
  return values as number[];
};

const fetchOpenAiEmbedding = async (text: string): Promise<number[] | null> => {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;

  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'text-embedding-3-small',
      input: text,
      dimensions: EMBEDDING_DIMENSIONS,
    }),
    signal: AbortSignal.timeout(EMBEDDING_TIMEOUT_MS),
  });

  if (!response.ok) return null;

  const json = (await response.json()) as { data?: Array<{ embedding?: unknown }> };
  const values = json.data?.[0]?.embedding;
  if (!Array.isArray(values) || values.length !== EMBEDDING_DIMENSIONS) return null;
  return values as number[];
};

/**
 * 설정된 환경 변수(`GEMINI_API_KEY` 우선, 없으면 `OPENAI_API_KEY`)에 따라
 * 768차원 임베딩 벡터를 생성합니다.
 * 키가 없거나 API 호출이 실패하면 예외를 던지지 않고 `null`을 반환해
 * 키워드 검색 폴백이 안전하게 동작하도록 합니다.
 */
export const generateEmbedding = async (rawText: string, task: EmbeddingTask): Promise<number[] | null> => {
  const provider = getEmbeddingProvider();
  if (!provider) return null;

  const text = rawText.trim().slice(0, MAX_EMBEDDING_INPUT_CHARS);
  if (!text) return null;

  try {
    if (provider === 'gemini') {
      return await fetchGeminiEmbedding(text, task);
    }
    return await fetchOpenAiEmbedding(text);
  } catch {
    return null;
  }
};
