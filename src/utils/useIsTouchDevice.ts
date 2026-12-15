import { useEffect, useState } from 'react';

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(pointer: coarse)').matches ||
    window.matchMedia?.('(max-width: 767px)').matches ||
    navigator.maxTouchPoints > 0
  );
}

export function useIsTouchDevice(): boolean {
  const [isTouch, setIsTouch] = useState<boolean>(detectTouchDevice);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mqCoarse = window.matchMedia('(pointer: coarse)');
    const mqSmall = window.matchMedia('(max-width: 767px)');
    const update = () => setIsTouch(detectTouchDevice());
    mqCoarse.addEventListener('change', update);
    mqSmall.addEventListener('change', update);
    return () => {
      mqCoarse.removeEventListener('change', update);
      mqSmall.removeEventListener('change', update);
    };
  }, []);

  return isTouch;
}
