import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getPreferredScrollBehavior } from '../../utils/motion';
import {
  AnimatedCounter,
  CursorSpotlight,
  PageTransition,
  ParallaxHeroLayer,
  ScrollProgressIndicator,
  ScrollReveal,
  SectionSeparator,
  StaggeredHeadline,
  TiltCard,
} from './MotionPrimitives';

describe('MotionPrimitives', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders StaggeredHeadline with preserved accessible heading text and word wrappers', () => {
    render(
      <StaggeredHeadline text="Every Moment Deserves a Stage." className="text-4xl font-bold" />,
    );

    const heading = screen.getByRole('heading', {
      level: 1,
      name: 'Every Moment Deserves a Stage.',
    });
    expect(heading).toBeInTheDocument();
    expect(screen.getByText('Every')).toHaveClass('stage-word-enter');
    expect(screen.getByText('Stage.')).toHaveClass('stage-word-enter');
  });

  it('renders PageTransition wrapper and updates when transitionKey changes', () => {
    const { rerender, container } = render(
      <PageTransition transitionKey="landing">
        <p>Landing Content</p>
      </PageTransition>,
    );

    expect(screen.getByText('Landing Content')).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass('stage-page-enter');

    rerender(
      <PageTransition transitionKey="events">
        <p>Discovery Content</p>
      </PageTransition>,
    );

    expect(screen.getByText('Discovery Content')).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass('stage-page-enter');
  });

  it('keeps ScrollReveal immediately visible when IntersectionObserver is unavailable', () => {
    vi.stubGlobal('IntersectionObserver', undefined);

    const { container } = render(
      <ScrollReveal>
        <p>RevealFallback</p>
      </ScrollReveal>,
    );

    expect(screen.getByText('RevealFallback')).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass('stage-scroll-visible');
  });

  it('reveals ScrollReveal when IntersectionObserver reports intersection', () => {
    let observerCallback: IntersectionObserverCallback | null = null;
    const observe = vi.fn();
    const disconnect = vi.fn();

    class MockIntersectionObserver {
      constructor(callback: IntersectionObserverCallback) {
        observerCallback = callback;
      }

      observe = observe;
      disconnect = disconnect;
      unobserve = vi.fn();
      takeRecords = vi.fn(() => []);
      root = null;
      rootMargin = '';
      thresholds = [0];
    }

    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: false,
        media: '(prefers-reduced-motion: reduce)',
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );

    const { container } = render(
      <ScrollReveal delayMs={40}>
        <p>ScrollTarget</p>
      </ScrollReveal>,
    );

    expect(observe).toHaveBeenCalledTimes(1);
    expect(container.firstElementChild).toHaveClass('stage-scroll-hidden');

    act(() => {
      observerCallback?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });

    expect(container.firstElementChild).toHaveClass('stage-scroll-visible');
    expect(disconnect).toHaveBeenCalled();
  });

  it('bypasses hidden scroll state when user prefers reduced motion', () => {
    vi.stubGlobal('IntersectionObserver', vi.fn());
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: true,
        media: '(prefers-reduced-motion: reduce)',
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );

    const { container } = render(
      <ScrollReveal>
        <p>ReducedMotionTarget</p>
      </ScrollReveal>,
    );

    expect(screen.getByText('ReducedMotionTarget')).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass('stage-scroll-visible');
  });

  it('disables CursorSpotlight and ScrollProgressIndicator on coarse pointers or reduced motion', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: query.includes('reduce'),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );

    const { container: spotlightOff } = render(<CursorSpotlight />);
    const { container: progressOff } = render(<ScrollProgressIndicator />);
    expect(spotlightOff.firstChild).toBeNull();
    expect(progressOff.firstChild).toBeNull();

    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: query.includes('pointer: fine'),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );

    const { container: spotlightOn } = render(<CursorSpotlight />);
    const { container: progressOn } = render(<ScrollProgressIndicator />);
    expect(spotlightOn.firstElementChild).not.toBeNull();
    expect(progressOn.firstElementChild).not.toBeNull();
  });

  it('applies TiltCard 3D perspective only for non-touch fine pointers and resets on pointerLeave', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: query.includes('pointer: fine'),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );

    const { container } = render(
      <TiltCard maxTiltDeg={4}>
        <div>Card Body</div>
      </TiltCard>,
    );

    const surface = container.firstElementChild as HTMLElement;
    vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 200,
      height: 100,
      right: 200,
      bottom: 100,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    fireEvent.pointerMove(surface, { pointerType: 'touch', clientX: 160, clientY: 20 });
    expect(surface.style.transform).toBe('');

    fireEvent.pointerMove(surface, { pointerType: 'mouse', clientX: 180, clientY: 20 });
    expect(surface.style.transform).toContain('perspective(960px)');

    fireEvent.pointerLeave(surface);
    expect(surface.style.transform).toBe('');
  });

  it('renders AnimatedCounter accurately and decorative SectionSeparator cleanly', () => {
    render(
      <div>
        <span data-testid="count-val">
          <AnimatedCounter value={42} durationMs={0} />
        </span>
        <SectionSeparator />
      </div>,
    );

    expect(screen.getByTestId('count-val')).toHaveTextContent('42');
  });

  it('animates AnimatedCounter reliably to target under React StrictMode without freezing', () => {
    let rafQueue: FrameRequestCallback[] = [];
    let nowMs = 0;

    vi.stubGlobal(
      'requestAnimationFrame',
      vi.fn((cb: FrameRequestCallback) => {
        rafQueue.push(cb);
        return rafQueue.length;
      }),
    );
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.spyOn(performance, 'now').mockImplementation(() => nowMs);

    const { rerender } = render(
      <StrictMode>
        <span data-testid="strict-count">
          <AnimatedCounter value={0} durationMs={300} />
        </span>
      </StrictMode>,
    );

    expect(screen.getByTestId('strict-count')).toHaveTextContent('0');

    rerender(
      <StrictMode>
        <span data-testid="strict-count">
          <AnimatedCounter value={18} durationMs={300} />
        </span>
      </StrictMode>,
    );

    act(() => {
      nowMs = 150;
      const batch = [...rafQueue];
      rafQueue = [];
      for (const cb of batch) {
        cb(nowMs);
      }
    });

    act(() => {
      nowMs = 350;
      const batch = [...rafQueue];
      rafQueue = [];
      for (const cb of batch) {
        cb(nowMs);
      }
    });

    expect(screen.getByTestId('strict-count')).toHaveTextContent('18');
  });

  it('applies ParallaxHeroLayer scale headroom cleanly on scroll and respects reduced motion scroll behavior', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: query.includes('pointer: fine'),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );
    expect(getPreferredScrollBehavior()).toBe('smooth');

    const { container } = render(
      <ParallaxHeroLayer>
        <div>Hero Art</div>
      </ParallaxHeroLayer>,
    );
    expect((container.firstElementChild as HTMLElement).style.transform).toContain('scale(1.09)');

    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: query.includes('reduce'),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );
    expect(getPreferredScrollBehavior()).toBe('auto');
  });
});
