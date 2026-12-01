'use client';

import { Button } from '@/components/ui/button';
import { useTheme } from '@/providers/theme-provider';
import { Moon, Sun } from 'lucide-react';

const ThemeSwitcher = () => {
  const { resolvedTheme, setTheme } = useTheme();

  if (!resolvedTheme) {
    return <div className="h-8 w-8" aria-hidden="true" />;
  }

  const isDark = resolvedTheme === 'dark';

  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-8 w-8 rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground active:scale-90 transition-all"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
    >
      {isDark ? <Moon className="size-4" aria-hidden="true" /> : <Sun className="size-4" aria-hidden="true" />}
    </Button>
  );
};
export default ThemeSwitcher;
