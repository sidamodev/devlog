import { cn } from '@/lib/utils';

const TEXT_COLOR_CLASSES: Record<string, string> = {
  gray: 'text-zinc-500 dark:text-zinc-400',
  brown: 'text-amber-800 dark:text-amber-400',
  red: 'text-red-600 dark:text-red-400',
  orange: 'text-orange-600 dark:text-orange-400',
  yellow: 'text-yellow-600 dark:text-yellow-400',
  green: 'text-emerald-600 dark:text-emerald-400',
  blue: 'text-sky-600 dark:text-sky-400',
  purple: 'text-purple-600 dark:text-purple-400',
  pink: 'text-pink-600 dark:text-pink-400',
};

const BG_COLOR_CLASSES: Record<string, string> = {
  gray: 'bg-zinc-200/70 dark:bg-zinc-700/60',
  brown: 'bg-amber-900/15 dark:bg-amber-900/40',
  red: 'bg-red-500/15 dark:bg-red-500/25',
  orange: 'bg-orange-500/15 dark:bg-orange-500/25',
  yellow: 'bg-yellow-400/25 dark:bg-yellow-500/25',
  green: 'bg-emerald-500/15 dark:bg-emerald-500/25',
  blue: 'bg-sky-500/15 dark:bg-sky-500/25',
  purple: 'bg-purple-500/15 dark:bg-purple-500/25',
  pink: 'bg-pink-500/15 dark:bg-pink-500/25',
};

const TEXT_ALIGNMENT_CLASSES: Record<string, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
  justify: 'text-justify',
};

const FIGURE_ALIGNMENT_CLASSES: Record<string, string> = {
  left: 'items-start',
  center: 'items-center',
  right: 'items-end',
};

export type StyledBlockProps = {
  textColor?: string;
  backgroundColor?: string;
  textAlignment?: string;
};

export const getInlineColorClassName = (textColor?: string, backgroundColor?: string): string => {
  const textClass = textColor && textColor !== 'default' ? TEXT_COLOR_CLASSES[textColor] : undefined;
  const bgClass = backgroundColor && backgroundColor !== 'default' ? BG_COLOR_CLASSES[backgroundColor] : undefined;

  return cn(textClass, bgClass && cn(bgClass, 'rounded px-0.5'));
};

export const getBlockStyleClassName = (props?: StyledBlockProps): string => {
  if (!props) return '';

  const textClass = props.textColor && props.textColor !== 'default' ? TEXT_COLOR_CLASSES[props.textColor] : undefined;
  const bgClass =
    props.backgroundColor && props.backgroundColor !== 'default' ? BG_COLOR_CLASSES[props.backgroundColor] : undefined;
  const alignClass =
    props.textAlignment && props.textAlignment !== 'left' ? TEXT_ALIGNMENT_CLASSES[props.textAlignment] : undefined;

  return cn(textClass, bgClass && cn(bgClass, 'rounded-md px-2 py-1'), alignClass);
};

export const getFigureAlignmentClassName = (textAlignment?: string): string =>
  textAlignment && textAlignment in FIGURE_ALIGNMENT_CLASSES ? FIGURE_ALIGNMENT_CLASSES[textAlignment] : 'items-start';
