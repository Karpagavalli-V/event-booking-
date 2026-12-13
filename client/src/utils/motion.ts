import { useEffect, useState, type CSSProperties } from 'react';

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setReduced(event.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return reduced;
}

export function useFinePointer(): boolean {
  const [finePointer, setFinePointer] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mediaQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const handleChange = (event: MediaQueryListEvent) => {
      setFinePointer(event.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return finePointer;
}

export const MOTION_TIMING = {
  pageMs: 320,
  revealMs: 520,
  staggerStepMs: 65,
  modalMs: 220,
  hoverMs: 200,
  counterMs: 450,
} as const;

export const MOTION_VARIANTS = {
  pageEnter: 'stage-page-enter',
  fadeUp: 'stage-reveal',
  cardStagger: 'stage-card-enter',
  modalBackdrop: 'stage-backdrop-enter',
  modalPanel: 'stage-modal-enter',
  toastPop: 'stage-toast-enter',
  valuePop: 'stage-value-pop',
  drawerExpand: 'stage-drawer-enter',
  floatingAmbient: 'stage-float-slow',
  ticketReveal: 'stage-ticket-reveal',
  separatorLine: 'stage-separator-line',
  gradientBorder: 'stage-gradient-border',
  shimmerSkeleton: 'stage-shimmer',
  interactiveCard:
    'transition duration-200 ease-out hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/50',
  tactilePress: 'transition duration-150 ease-out active:scale-[0.98]',
} as const;

export function getStaggerStyle(
  index: number,
  stepMs: number = MOTION_TIMING.staggerStepMs,
): CSSProperties {
  const cappedIndex = Math.min(Math.max(0, index), 9);
  return {
    animationDelay: `${cappedIndex * stepMs}ms`,
  };
}

export function getPreferredScrollBehavior(): ScrollBehavior {
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return 'auto';
  }
  return 'smooth';
}
