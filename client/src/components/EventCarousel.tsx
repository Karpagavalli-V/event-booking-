import { useRef, useState, type ReactNode } from 'react';
import type { EventItem } from '../services/eventApi';
import { formatDateTime, formatInr, formatVenueWithCity } from '../utils/format';
import {
  getStaggerStyle,
  MOTION_VARIANTS,
  usePrefersReducedMotion,
} from '../utils/motion';
import { getCategoryPhotography } from '../utils/posters';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  MapPinIcon,
} from './ui/Icons';
import { TiltCard } from './ui/MotionPrimitives';

interface EventCarouselProps {
  headingId: string;
  title: string;
  subtitle: string;
  badge?: ReactNode;
  spotlightTag?: string;
  events: EventItem[];
  referenceTime: number;
  onSelectEvent: (event: EventItem) => void;
}

export function EventCarousel({
  headingId,
  title,
  subtitle,
  badge,
  spotlightTag = 'Curated Spotlight',
  events,
  referenceTime,
  onSelectEvent,
}: EventCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);

  if (events.length === 0) {
    return null;
  }

  function handleStep(direction: -1 | 1) {
    const track = trackRef.current;
    const nextIndex = Math.min(Math.max(0, activeIndex + direction), events.length - 1);
    setActiveIndex(nextIndex);

    if (!track || typeof track.scrollBy !== 'function') {
      return;
    }

    const stepWidth = Math.max(280, Math.round(track.clientWidth * 0.72));
    track.scrollBy({
      left: direction * stepWidth,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id={headingId} className="text-lg font-bold tracking-tight text-white sm:text-xl">
            {title}
          </h2>
          <p className="text-xs text-zinc-400">{subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          {badge}
          {events.length > 1 ? (
            <div className="hidden items-center gap-1.5 sm:flex">
              <button
                type="button"
                aria-label="Scroll previous events"
                onClick={() => handleStep(-1)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-zinc-900 text-zinc-200 transition hover:border-white/30 hover:bg-zinc-800 hover:text-white active:scale-95"
              >
                <ChevronLeftIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Scroll next events"
                onClick={() => handleStep(1)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-zinc-900 text-zinc-200 transition hover:border-white/30 hover:bg-zinc-800 hover:text-white active:scale-95"
              >
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <div
        ref={trackRef}
        tabIndex={0}
        aria-label={`${title} carousel`}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') {
            handleStep(1);
          } else if (event.key === 'ArrowLeft') {
            handleStep(-1);
          }
        }}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/50"
      >
        {events.map((item, index) => {
          const isPast = new Date(item.dateTime).getTime() <= referenceTime;
          const isSoldOut = item.availableSeats <= 0;
          return (
            <div
              key={`carousel-${item.id}`}
              style={getStaggerStyle(index, 70)}
              className={`${MOTION_VARIANTS.cardStagger} w-[86%] shrink-0 snap-start sm:w-[48%] lg:w-[32%]`}
            >
              <TiltCard maxTiltDeg={3.5} className="h-full">
                <article
                  className={`${MOTION_VARIANTS.gradientBorder} group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-amber-500/25 bg-[#15141d] shadow-lg transition duration-300 will-change-transform hover:-translate-y-1 hover:border-amber-400/50`}
                >
                  <div className="relative h-36 overflow-hidden bg-zinc-900">
                    <img
                      src={getCategoryPhotography(item.category)}
                      alt=""
                      aria-hidden="true"
                      className="h-full w-full object-cover opacity-80 transition duration-700 group-hover:scale-[1.07]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-rose-500/10 via-transparent to-amber-400/15 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#15141d] via-black/35 to-black/25"
                    />
                    <div className="absolute inset-x-3.5 top-3 flex items-center justify-between gap-2">
                      <Badge variant="brand">{item.category}</Badge>
                      <span className="rounded-full border border-amber-400/40 bg-black/65 px-2.5 py-0.5 text-[10px] font-semibold text-amber-200 backdrop-blur-sm">
                        {spotlightTag}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h3 className="text-base font-bold text-white transition group-hover:text-amber-200">
                        {item.name}
                      </h3>
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-zinc-300">
                        <MapPinIcon className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                        <span className="truncate">
                          {formatVenueWithCity(item.venue, item.city)}
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-zinc-400">
                        {formatDateTime(item.dateTime)}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                      <div>
                        <p className="text-base font-extrabold text-white">
                          {formatInr(item.price)}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          {item.availableSeats} seats left
                        </p>
                      </div>
                      <Button
                        variant={isPast || isSoldOut ? 'secondary' : 'primary'}
                        size="sm"
                        magnetic={!isPast && !isSoldOut}
                        onClick={() => onSelectEvent(item)}
                      >
                        View Details
                      </Button>
                    </div>
                  </div>
                </article>
              </TiltCard>
            </div>
          );
        })}
      </div>
    </section>
  );
}
