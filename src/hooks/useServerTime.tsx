import { useState, useEffect } from 'react';
import { getCurrentTime, formatTimeShort } from '@/lib/attendance';

export function useServerTime() {
  const [time, setTime] = useState(getCurrentTime());

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(getCurrentTime());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return {
    time,
    formattedTime: formatTimeShort(time),
    formattedDate: time.toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    hours: time.getHours(),
    minutes: time.getMinutes(),
    seconds: time.getSeconds(),
  };
}
