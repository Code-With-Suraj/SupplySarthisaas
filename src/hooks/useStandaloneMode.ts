import { useEffect, useState } from 'react';

export function useStandaloneMode(): boolean {
  const getStandalone = () => {
    if (typeof window === 'undefined') return false;
    const displayMode = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
    const iosStandalone = Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    return displayMode || iosStandalone;
  };

  const [isStandalone, setIsStandalone] = useState<boolean>(getStandalone);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(display-mode: standalone)');
    const onChange = () => setIsStandalone(getStandalone());
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    mql.addListener(onChange);
    return () => mql.removeListener(onChange);
  }, []);

  return isStandalone;
}

