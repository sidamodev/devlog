'use client';

import { formatDate, formatStaticDate } from '@/lib/format-date';
import { useSyncExternalStore } from 'react';

const emptySubscribe = () => () => {};

type RelativeTimeProps = {
  date: string;
  className?: string;
};

export function RelativeTime({ date, className }: RelativeTimeProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  return (
    <time dateTime={date} className={className}>
      {isClient ? formatDate(date) : formatStaticDate(date)}
    </time>
  );
}
