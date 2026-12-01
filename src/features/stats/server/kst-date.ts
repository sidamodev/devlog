const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * 임의의 시각을 KST(Asia/Seoul, UTC+9) 기준 날짜 키(`YYYY-MM-DD`)로 변환합니다.
 */
export const toKstDateKey = (date: Date): string =>
  new Date(date.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);

/**
 * Postgres `@db.Date`에서 읽은 Date 값을 `YYYY-MM-DD` 키로 변환합니다.
 */
export const pgDateToKey = (date: Date): string => date.toISOString().slice(0, 10);

/**
 * `YYYY-MM-DD` 키를 Postgres `@db.Date` 저장용 UTC 자정 Date로 변환합니다.
 */
export const keyToPgDate = (key: string): Date => new Date(`${key}T00:00:00.000Z`);

/**
 * KST `YYYY-MM-DD` 날짜의 시작 시각(KST 00:00:00)에 해당하는 UTC Date를 반환합니다.
 */
export const kstDateKeyToUtcStart = (key: string): Date => {
  const utcMidnight = new Date(`${key}T00:00:00.000Z`).getTime();
  return new Date(utcMidnight - KST_OFFSET_MS);
};

/**
 * `YYYY-MM-DD` 키에 `days`일을 더하거나 뺀 날짜 키를 반환합니다.
 */
export const shiftDateKey = (key: string, days: number): string => {
  const base = new Date(`${key}T00:00:00.000Z`).getTime();
  return new Date(base + days * DAY_MS).toISOString().slice(0, 10);
};

/**
 * 두 `YYYY-MM-DD` 키 사이의 일수 차이(`to - from`)를 반환합니다.
 */
export const diffDateKeys = (fromKey: string, toKey: string): number => {
  const from = new Date(`${fromKey}T00:00:00.000Z`).getTime();
  const to = new Date(`${toKey}T00:00:00.000Z`).getTime();
  return Math.round((to - from) / DAY_MS);
};

/**
 * `YYYY-MM-DD` 키의 요일 인덱스를 반환합니다. (`0 = 월` ... `6 = 일`)
 */
export const getWeekdayIndexMonFirst = (key: string): number => {
  const utcDay = new Date(`${key}T00:00:00.000Z`).getUTCDay(); // 0=Sun..6=Sat
  return (utcDay + 6) % 7;
};

/**
 * `YYYY-MM-DD` 키가 속한 주의 월요일 날짜 키를 반환합니다.
 */
export const getWeekStartMondayKey = (key: string): string => {
  const offset = getWeekdayIndexMonFirst(key);
  return shiftDateKey(key, -offset);
};

/**
 * `YYYY-MM-DD` 키에서 `M.D` 형식의 짧은 라벨을 만듭니다.
 */
export const formatShortMonthDay = (key: string): string => {
  const [, month, day] = key.split('-');
  return `${Number(month)}.${Number(day)}`;
};

/**
 * `YYYY-MM-DD` 키에서 `YYYY.MM` 형식의 월 키를 만듭니다.
 */
export const toMonthKey = (key: string): string => key.slice(0, 7);
