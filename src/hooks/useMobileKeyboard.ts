import { useEffect, useState } from 'react';

export function useMobileKeyboard() {
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;

    const update = () => {
      const diff = window.innerHeight - vv.height;
      const open = diff > 140;
      setIsKeyboardOpen(open);
      setKeyboardHeight(open ? Math.round(diff) : 0);
    };

    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);

  return { isKeyboardOpen, keyboardHeight };
}

