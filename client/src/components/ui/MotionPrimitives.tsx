import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import {
  getStaggerStyle,
  MOTION_TIMING,
  MOTION_VARIANTS,
  useFinePointer,
  usePrefersReducedMotion,
} from '../../utils/motion';

export function PageTransition({
  transitionKey,
  children,
}: {
  transitionKey: string;
  children: ReactNode;
}) {
  return (
    <div key={transitionKey} className={MOTION_VARIANTS.pageEnter}>
      {children}
    </div>
  );
}

export function ScrollReveal({
  children,
  className = '',
  delayMs = 0,
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState<boolean>(
    () => reducedMotion || typeof IntersectionObserver === 'undefined',
  );

  useEffect(() => {
    if (isVisible) {
      return;
    }
    const element = containerRef.current;
    if (!element || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -24px 0px' },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [isVisible]);

  const delayStyle: CSSProperties | undefined =
    delayMs > 0 && !reducedMotion ? { transitionDelay: `${delayMs}ms` } : undefined;

  return (
    <div
      ref={containerRef}
      style={delayStyle}
      className={`stage-scroll-base ${
        isVisible || reducedMotion ? 'stage-scroll-visible' : 'stage-scroll-hidden'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function StaggeredHeadline({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  const words = text.trim().split(/\s+/);

  return (
    <h1 aria-label={text} className={className}>
      <span aria-hidden="true">
        {words.map((word, index) => (
          <span key={`${word}-${index}`}>
            <span
              className="stage-word-enter inline-block"
              style={getStaggerStyle(index, 55)}
            >
              {word}
            </span>
            {index < words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </span>
    </h1>
  );
}

export function ScrollProgressIndicator() {
  const reducedMotion = usePrefersReducedMotion();
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || reducedMotion) {
      return;
    }

    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const bar = barRef.current;
      if (!bar) {
        return;
      }
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      bar.style.transform = `scaleX(${ratio})`;
    };

    const handleScroll = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [reducedMotion]);

  if (reducedMotion) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2.5px] bg-transparent"
    >
      <div
        ref={barRef}
        style={{ transform: 'scaleX(0)' }}
        className="h-full w-full origin-left bg-gradient-to-r from-rose-500 via-fuchsia-400 to-amber-400 transition-opacity duration-150"
      />
    </div>
  );
}

export function CursorSpotlight() {
  const reducedMotion = usePrefersReducedMotion();
  const finePointer = useFinePointer();
  const spotlightRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || reducedMotion || !finePointer) {
      return;
    }

    let rafId = 0;
    let nextX = -999;
    let nextY = -999;

    const commitPosition = () => {
      rafId = 0;
      const el = spotlightRef.current;
      if (!el) {
        return;
      }
      el.style.transform = `translate3d(${nextX - 240}px, ${nextY - 240}px, 0)`;
      el.style.opacity = '1';
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') {
        return;
      }
      nextX = event.clientX;
      nextY = event.clientY;
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(commitPosition);
      }
    };

    const handlePointerLeave = () => {
      if (spotlightRef.current) {
        spotlightRef.current.style.opacity = '0';
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, [finePointer, reducedMotion]);

  if (reducedMotion || !finePointer) {
    return null;
  }

  return (
    <div
      ref={spotlightRef}
      aria-hidden="true"
      style={{ opacity: 0, transform: 'translate3d(-999px, -999px, 0)' }}
      className="stage-pointer-only pointer-events-none fixed left-0 top-0 z-10 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(244,63,94,0.08)_0%,rgba(245,158,11,0.035)_40%,transparent_72%)] transition-opacity duration-300 will-change-transform"
    />
  );
}

export function TiltCard({
  children,
  className = '',
  maxTiltDeg = 4,
}: {
  children: ReactNode;
  className?: string;
  maxTiltDeg?: number;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const finePointer = useFinePointer();
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);
  const canTilt = !reducedMotion && finePointer;

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!canTilt || event.pointerType === 'touch') {
      return;
    }
    const el = surfaceRef.current;
    if (!el) {
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }
    const relX = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const relY = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    const rotateY = (relX - 0.5) * maxTiltDeg * 2;
    const rotateX = (0.5 - relY) * maxTiltDeg * 2;

    el.style.transform = `perspective(960px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
    if (sheenRef.current) {
      sheenRef.current.style.opacity = '1';
      sheenRef.current.style.background = `radial-gradient(circle at ${(relX * 100).toFixed(1)}% ${(relY * 100).toFixed(1)}%, rgba(255,255,255,0.12), rgba(251,113,133,0.06) 38%, transparent 70%)`;
    }
  }

  function resetTilt() {
    if (surfaceRef.current) {
      surfaceRef.current.style.transform = '';
    }
    if (sheenRef.current) {
      sheenRef.current.style.opacity = '0';
    }
  }

  return (
    <div
      ref={surfaceRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      className={`relative rounded-2xl transition-transform duration-200 ease-out will-change-transform ${className}`}
    >
      {canTilt ? (
        <div
          ref={sheenRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] transition-opacity duration-200"
        />
      ) : null}
      {children}
    </div>
  );
}

export function AnimatedCounter({
  value,
  durationMs = MOTION_TIMING.counterMs,
}: {
  value: number;
  durationMs?: number;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const [displayValue, setDisplayValue] = useState<number>(value);
  const displayedRef = useRef<number>(value);

  useEffect(() => {
    const startVal = displayedRef.current;

    if (
      reducedMotion ||
      typeof window === 'undefined' ||
      typeof window.requestAnimationFrame !== 'function' ||
      startVal === value ||
      durationMs <= 0
    ) {
      displayedRef.current = value;
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + (value - startVal) * eased);
      displayedRef.current = current;
      setDisplayValue(current);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [durationMs, reducedMotion, value]);

  const effectiveValue =
    reducedMotion ||
    typeof window === 'undefined' ||
    typeof window.requestAnimationFrame !== 'function' ||
    durationMs <= 0
      ? value
      : displayValue;

  return <>{effectiveValue}</>;
}

export function SectionSeparator({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`relative flex items-center py-2 ${className}`}>
      <div
        className={`${MOTION_VARIANTS.separatorLine} h-px w-full bg-gradient-to-r from-transparent via-white/15 to-transparent`}
      />
      <span className="absolute left-1/2 h-1.5 w-8 -translate-x-1/2 rounded-full bg-gradient-to-r from-rose-500/70 via-fuchsia-400/70 to-amber-400/70 blur-[1px]" />
    </div>
  );
}

export function ParallaxHeroLayer({
  children,
  className = '',
  maxShiftPx = 16,
}: {
  children: ReactNode;
  className?: string;
  maxShiftPx?: number;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const finePointer = useFinePointer();
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || reducedMotion || !finePointer) {
      return;
    }

    let rafId = 0;

    const updateOffset = () => {
      rafId = 0;
      const el = layerRef.current;
      if (!el) {
        return;
      }
      const shift = Math.min(maxShiftPx, Math.max(0, window.scrollY * 0.045));
      // Vertical scale provides >= maxShiftPx bleed on both edges to prevent top seams on scroll
      el.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0) scale(1.09)`;
    };

    const onScroll = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateOffset);
      }
    };

    updateOffset();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', onScroll);
    };
  }, [finePointer, maxShiftPx, reducedMotion]);

  return (
    <div
      ref={layerRef}
      className={`will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}
