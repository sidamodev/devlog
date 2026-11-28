'use client';

import { Button } from '@/components/ui/button';
import { useTheme } from '@/providers/theme-provider';
import { LuMoon, LuSun } from 'react-icons/lu';

const ThemeSwitcher = () => {
  const { resolvedTheme, setTheme } = useTheme();

  if (!resolvedTheme) {
    return <div className="h-8 w-8" aria-hidden="true" />;
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-8 w-8 rounded-full text-muted-foreground hover:bg-muted/80 hover:text-foreground transition-all"
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
      aria-label="Toggle theme"
    >
      {resolvedTheme === 'dark' ? <LuMoon className="size-4" /> : <LuSun className="size-4" />}
    </Button>
  );
};
export default ThemeSwitcher;
