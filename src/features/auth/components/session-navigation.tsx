'use client';

import { useEffect } from 'react';
import { authChannel } from '../auth-client';

export function SessionNavigation() {
  useEffect(() => {
    function onSessionChange() {
      window.location.replace('/');
    }

    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }

    authChannel?.addEventListener('message', onSessionChange);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      authChannel?.removeEventListener('message', onSessionChange);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  return null;
}
