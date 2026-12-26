import { useEffect } from 'react';

/** Sets the browser tab title, e.g. "Log in · HireLane". */
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · HireLane` : 'HireLane';
  }, [title]);
}
