
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export function ScrollToTop() {
  const { pathname, state } = useLocation();

  useEffect(() => {
    const navState = state as { restoreBlogScroll?: boolean } | null;
    if (pathname === '/blog' && navState?.restoreBlogScroll) {
      return;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, state]);

  return null;
}