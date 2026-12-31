import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { berlin } from '@/logic/dates';

// Local time in Konstanz. Refreshes on the minute and when the app returns to the foreground.
export function useNow() {
  const [now, setNow] = useState(() => berlin());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => { setNow(berlin()); timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50); };
    timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') setNow(berlin()); });
    return () => { clearTimeout(timer); sub.remove(); };
  }, []);
  return now;
}
