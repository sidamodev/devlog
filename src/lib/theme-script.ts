export const THEME_STORAGE_KEY = 'theme';

export type Theme = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

/**
 * 첫 페인트 전(FOUC 방지)에 localStorage / OS 설정을 읽어
 * `<html>`의 class와 `color-scheme`을 동기적으로 적용하는 인라인 스크립트입니다.
 * RootLayout(Server Component)의 `<head>`에서만 렌더링합니다.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var t=localStorage.getItem(k);var m=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';var r=(t==='light'||t==='dark')?t:m;var d=document.documentElement;d.classList.remove('light','dark');d.classList.add(r);d.style.colorScheme=r;}catch(e){}})();`;
