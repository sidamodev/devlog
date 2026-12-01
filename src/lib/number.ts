/**
 * 값이 안전한 양의 정수(자연수, `1 <= value <= Number.MAX_SAFE_INTEGER`)인지 검증합니다.
 */
export const isPositiveInt = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
