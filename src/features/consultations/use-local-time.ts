'use client';

import { useSyncExternalStore } from 'react';

function currentMinute() {
  return Math.floor(Date.now() / 60000) * 60000;
}

// Every slot starts and ends on a minute boundary. Recheck immediately after a tab sleeps.
function subscribe(notify: () => void) {
  let timer: number;
  function schedule() {
    timer = window.setTimeout(
      () => {
        notify();
        schedule();
      },
      60000 - (Date.now() % 60000),
    );
  }
  schedule();
  document.addEventListener('visibilitychange', notify);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', notify);
  };
}

export function useLocalTime() {
  const now = useSyncExternalStore(subscribe, currentMinute, () => null);
  return now === null ? null : { now, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone };
}
