import { format, formatDistanceToNow, isSameYear } from 'date-fns';
import { ko } from 'date-fns/locale';

const kstDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const kstJoinedDateFormatter = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: 'long',
});

/**
 * 현재 시각(`new Date()`)을 참조하지 않는 결정적 날짜 포맷(`yyyy.MM.dd`, KST).
 * SSR / 프리렌더 단계에서 안전하게 사용할 수 있습니다.
 */
export function formatStaticDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return '';
  return kstDateFormatter.format(d).replace(/-/g, '.');
}

/**
 * 프로필 가입일용 결정적 연·월 포맷(`2026년 5월`, KST).
 * 현재 시각을 참조하지 않으므로 SSR / 프리렌더에서도 안전합니다.
 */
export function formatJoinedDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return '';
  return kstJoinedDateFormatter.format(d);
}

export function formatDate(date: Date | string, now: Date = new Date()): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const diff = (now.getTime() - d.getTime()) / 1000; // 현재 시간과의 차이(초)

  // 1분 미만일 때
  if (diff < 60) {
    return '방금 전';
  }

  // 3일 미만일 때 - 상대 시간 표시
  if (diff < 60 * 60 * 24 * 3) {
    return formatDistanceToNow(d, { addSuffix: true, locale: ko });
  }

  // 3일 이상일 때
  // 올해 게시물이면 "M월 d일"
  if (isSameYear(d, now)) {
    return format(d, 'M월 d일', { locale: ko });
  }

  // 작년 이전 게시물이면 "yyyy.MM.dd"
  return format(d, 'yyyy.MM.dd');
}
