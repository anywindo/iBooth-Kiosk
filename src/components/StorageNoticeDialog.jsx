import { useEffect } from 'react';

export function StorageNoticeDialog() {
  useEffect(() => {
    try {
      if (!window.localStorage.getItem('ibooth-cookie-consent')) {
        window.localStorage.setItem('ibooth-cookie-consent', 'true');
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  return null;
}
