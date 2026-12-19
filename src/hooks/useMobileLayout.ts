import { useMediaQuery } from './useMediaQuery';

export interface MobileLayoutState {
  isSmallMobile: boolean; // 320px - 374px
  isMobile: boolean; // < 768px
  isTablet: boolean; // 768px - 1023px
  isDesktop: boolean; // >= 1024px
  isTouchLayout: boolean; // < 1024px
}

export function useMobileLayout(): MobileLayoutState {
  const isSmallMobile = useMediaQuery('(max-width: 374px)');
  const isMobile = useMediaQuery('(max-width: 767px)');
  const isTablet = useMediaQuery('(min-width: 768px) and (max-width: 1023px)');
  const isDesktop = useMediaQuery('(min-width: 1024px)');

  return {
    isSmallMobile,
    isMobile,
    isTablet,
    isDesktop,
    isTouchLayout: !isDesktop,
  };
}

