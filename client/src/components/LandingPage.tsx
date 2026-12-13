import { useCallback, useEffect, useState } from 'react';
import heroStageImage from '../assets/hero-stage.jpg';
import { ApiHttpError } from '../services/apiClient';
import type { LoginResult } from '../services/authApi';
import { bookEventTickets, type BookTicketsResult } from '../services/bookingApi';
import { fetchUpcomingEvents, type EventItem } from '../services/eventApi';
import { formatDateTime, formatInr, formatVenueWithCity } from '../utils/format';
import {
  getPreferredScrollBehavior,
  getStaggerStyle,
  MOTION_VARIANTS,
} from '../utils/motion';
import {
  FEATURED_CATEGORIES,
  formatShortDateChip,
  getCategoryPhotography,
} from '../utils/posters';
import { EventDetailModal } from './EventDetailModal';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import {
  ParallaxHeroLayer,
  ScrollReveal,
  SectionSeparator,
  StaggeredHeadline,
  TiltCard,
} from './ui/MotionPrimitives';
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  MapPinIcon,
  SearchIcon,
  ShieldIcon,
  SparklesIcon,
  TicketIcon,
} from './ui/Icons';

interface LandingPageProps {
  session: LoginResult | null;
  onExploreEvents: () => void;
  onSelectCategory: (category: string) => void;
  onOpenBookings: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onSessionExpired?: () => void;
  onNotify?: (kind: 'success' | 'error', text: string) => void;
}

const TRUST_PILLARS = [
  {
    id: 'availability',
    code: '01',
    title: 'Real-Time Seat Availability',
    description:
      'Live inventory updates immediately on every reservation and cancellation so remaining counts stay accurate.',
    icon: TicketIcon,
    accentClass: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  },
  {
    id: 'security',
    code: '02',
    title: 'Secure Booking',
    description:
      'Transactional seat locking prevents overbooking even when high-demand tickets are claimed concurrently.',
    icon: ShieldIcon,
    accentClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  },
  {
    id: 'pricing',
    code: '03',
    title: 'Transparent Pricing',
    description:
      'Clear per-ticket pricing with zero surprise checkout fees and the exact ticket rate locked on your pass.',
    icon: CheckCircleIcon,
    accentClass: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  },
  {
    id: 'management',
    code: '04',
    title: 'Easy Booking Management',
    description:
      'Review upcoming reservations, ticket counts, venues, and order status anytime inside My Bookings.',
    icon: CalendarIcon,
    accentClass: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  },
  {
    id: 'cancellation',
    code: '05',
    title: 'Flexible Pre-Event Cancellation',
    description:
      'Plans change—cancel eligible confirmed bookings before the event starts and restore seats automatically.',
    icon: ClockIcon,
    accentClass: 'border-purple-500/30 bg-purple-500/10 text-purple-300',
  },
];

const STEPS = [
  {
    number: '01',
    heading: '01 — Discover',
    description: 'Explore upcoming events and find experiences you love.',
    icon: SearchIcon,
    badgeClass: 'border-rose-500/40 bg-rose-500/15 text-rose-200',
  },
  {
    number: '02',
    heading: '02 — Select',
    description: 'Choose the event and ticket quantity.',
    icon: TicketIcon,
    badgeClass: 'border-amber-500/40 bg-amber-500/15 text-amber-200',
  },
  {
    number: '03',
    heading: '03 — Confirm',
    description: 'Complete your reservation with real-time seat availability.',
    icon: CheckCircleIcon,
    badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200',
  },
];

function getCategoryLayoutClass(index: number): string {
  if (index === 0) {
    return 'min-h-[260px] sm:min-h-[280px] lg:col-span-6 lg:row-span-2 lg:min-h-[456px]';
  }
  if (index === 1) {
    return 'min-h-[225px] lg:col-span-6';
  }
  if (index === 4) {
    return 'min-h-[210px] sm:col-span-2 lg:col-span-12 lg:min-h-[215px]';
  }
  return 'min-h-[215px] lg:col-span-3';
}

export function LandingPage({
  session,
  onExploreEvents,
  onSelectCategory,
  onOpenBookings,
  onOpenAuth,
  onSessionExpired,
  onNotify,
}: LandingPageProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [referenceTime, setReferenceTime] = useState(() => Date.now());
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isAuthenticated = session !== null;
  const authToken = session?.token ?? '';

  useEffect(() => {
    const timer = setInterval(() => {
      setReferenceTime(Date.now());
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  const loadFeaturedEvents = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchUpcomingEvents();
      setEvents(data);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to load featured upcoming events.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchUpcomingEvents()
      .then((data) => {
        if (!cancelled) {
          setEvents(data);
          setErrorMessage(null);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Unable to load featured upcoming events.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleBookFromModal(
    eventId: string,
    tickets: number,
  ): Promise<BookTicketsResult | void> {
    if (!authToken) {
      return;
    }
    try {
      const result = await bookEventTickets(eventId, tickets, authToken);
      const eventName = events.find((item) => item.id === eventId)?.name ?? 'event';
      setEvents((prev) =>
        prev.map((item) =>
          item.id === eventId ? { ...item, availableSeats: result.availableSeats } : item,
        ),
      );
      setSelectedEvent((prev) =>
        prev && prev.id === eventId
          ? { ...prev, availableSeats: result.availableSeats }
          : prev,
      );
      onNotify?.(
        'success',
        `Booked ${tickets} ticket${tickets === 1 ? '' : 's'} for "${eventName}".`,
      );
      return result;
    } catch (error) {
      if (error instanceof ApiHttpError && error.status === 401) {
        setSelectedEvent(null);
        onSessionExpired?.();
        return;
      }
      throw error;
    }
  }

  function scrollToHowItWorks() {
    if (typeof window !== 'undefined') {
      document
        .getElementById('how-it-works')
        ?.scrollIntoView({ behavior: getPreferredScrollBehavior() });
    }
  }

  const featuredEvents = events.slice(0, 3);

  return (
    <div className="space-y-16 sm:space-y-20">
      {/* 1. Preserved Hero with Optimized Height & Framing */}
      <section
        aria-label="StagePass Hero"
        className={`${MOTION_VARIANTS.pageEnter} relative overflow-hidden rounded-3xl border border-white/15 bg-[#0c0c12] shadow-2xl shadow-black/50`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-24 right-8 h-64 w-64 rounded-full bg-rose-500/15 blur-3xl ${MOTION_VARIANTS.floatingAmbient}`}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-12 h-56 w-56 rounded-full bg-fuchsia-500/10 blur-3xl"
        />
        <ParallaxHeroLayer className="pointer-events-none absolute inset-0">
          <img
            src={heroStageImage}
            alt="Concert stage lit by warm crimson and amber beams before a packed hall"
            className="h-full w-full object-cover object-[72%_42%] opacity-90"
          />
        </ParallaxHeroLayer>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#09090d] via-[#09090d]/88 to-[#09090d]/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#09090d] via-transparent to-black/30"
        />

        <div className="relative z-10 flex min-h-[380px] flex-col justify-between p-6 sm:min-h-[410px] sm:p-9 lg:min-h-[435px] lg:p-11">
          <div className="max-w-2xl pt-1 sm:pt-2">
            <span
              className={`inline-flex items-center gap-2 rounded-full border border-rose-400/35 bg-rose-500/15 px-3.5 py-1 text-xs font-semibold tracking-wide text-rose-200 backdrop-blur-md ${MOTION_VARIANTS.fadeUp}`}
            >
              <SparklesIcon className="h-3.5 w-3.5" />
              StagePass · Live Experiences &amp; Box Office
            </span>

            <StaggeredHeadline
              text="Every Moment Deserves a Stage."
              className="mt-4 text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[3.35rem]"
            />

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-200 sm:text-base lg:text-[1.0625rem]">
              Discover live concerts, technology summits, leadership forums, and hands-on workshops
              on StagePass—engineered for real-time seat clarity and effortless ticket reservations.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3.5">
              <Button variant="primary" size="lg" magnetic onClick={onExploreEvents}>
                <span>Explore Events</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Button>
              <Button variant="secondary" size="lg" magnetic onClick={scrollToHowItWorks}>
                <span>How It Works</span>
              </Button>
            </div>
          </div>

          <div className="mt-7 grid gap-3 border-t border-white/10 pt-5 sm:grid-cols-3">
            <div
              style={getStaggerStyle(0, 70)}
              className={`${MOTION_VARIANTS.cardStagger} rounded-2xl border border-white/10 bg-black/50 px-4 py-3 backdrop-blur-md transition-colors duration-200 hover:border-white/25`}
            >
              <p className="text-xs font-semibold text-white">Real-Time Seat Availability</p>
              <p className="mt-0.5 text-xs text-zinc-300">
                Inventory locked atomically at confirmation
              </p>
            </div>
            <div
              style={getStaggerStyle(1, 70)}
              className={`${MOTION_VARIANTS.cardStagger} rounded-2xl border border-white/10 bg-black/50 px-4 py-3 backdrop-blur-md transition-colors duration-200 hover:border-white/25`}
            >
              <p className="text-xs font-semibold text-white">Upfront Pricing</p>
              <p className="mt-0.5 text-xs text-zinc-300">
                Displayed ticket rate preserved per booking
              </p>
            </div>
            <div
              style={getStaggerStyle(2, 70)}
              className={`${MOTION_VARIANTS.cardStagger} rounded-2xl border border-white/10 bg-black/50 px-4 py-3 backdrop-blur-md transition-colors duration-200 hover:border-white/25`}
            >
              <p className="text-xs font-semibold text-white">Pre-Event Flexibility</p>
              <p className="mt-0.5 text-xs text-zinc-300">
                Self-service cancellation before showtime
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Categories — Editorial Asymmetric Showcase */}
      <ScrollReveal delayMs={30}>
        <section
          id="featured-categories"
          aria-labelledby="featured-categories-heading"
          className="space-y-6"
        >
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-rose-400">
              Curated Categories
            </p>
            <h2
              id="featured-categories-heading"
              className="mt-1.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
            >
              Find Your Kind of Room
            </h2>
          </div>
          <button
            type="button"
            onClick={onExploreEvents}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-300 transition hover:text-white"
          >
            <span>Browse complete catalog</span>
            <ArrowRightIcon className="h-4 w-4 text-rose-400" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
          {FEATURED_CATEGORIES.map((category, index) => {
            const isLead = index === 0;
            const isPanoramic = index === 4;
            const indexLabel = String(index + 1).padStart(2, '0');

            return (
              <button
                key={category.id}
                type="button"
                style={getStaggerStyle(index, 65)}
                onClick={() => onSelectCategory(category.filterValue)}
                className={`${MOTION_VARIANTS.cardStagger} ${MOTION_VARIANTS.interactiveCard} group relative flex flex-col justify-end overflow-hidden rounded-2xl border border-white/15 bg-[#121218] text-left hover:border-rose-400/50 ${getCategoryLayoutClass(
                  index,
                )}`}
              >
                <img
                  src={category.image}
                  alt={category.title}
                  className={`absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105 ${
                    isPanoramic ? 'object-[70%_35%]' : 'object-center'
                  }`}
                />
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 ${
                    isPanoramic
                      ? 'bg-gradient-to-r from-[#09090d] via-[#09090d]/85 to-black/20'
                      : 'bg-gradient-to-t from-[#09090d] via-[#09090d]/60 to-black/20'
                  }`}
                />

                <div
                  className={`relative z-10 ${
                    isLead
                      ? 'p-6 sm:p-8'
                      : isPanoramic
                        ? 'max-w-xl p-6 sm:p-7'
                        : 'p-5'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold tracking-widest text-rose-300/90">
                      {indexLabel}
                    </span>
                    <span className="inline-block rounded-full border border-white/20 bg-black/60 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-200 backdrop-blur-md">
                      {category.accentLabel}
                    </span>
                  </div>
                  <h3
                    className={`mt-2.5 font-extrabold tracking-tight text-white transition group-hover:text-rose-200 ${
                      isLead ? 'text-2xl sm:text-3xl' : 'text-xl'
                    }`}
                  >
                    {category.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                    {category.description}
                  </p>
                  <span className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300 transition group-hover:translate-x-1">
                    <span>Explore {category.title}</span>
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
        </section>
      </ScrollReveal>

      {/* 3. Featured Events — Collector Ticket-Stub Poster Cards (Live Backend Data) */}
      <ScrollReveal delayMs={45}>
        <section
          id="featured-events"
          aria-labelledby="featured-events-heading"
          className="space-y-6"
        >
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
              Now On Stage
            </p>
            <h2
              id="featured-events-heading"
              className="mt-1.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
            >
              Featured Upcoming Events
            </h2>
          </div>

          <Button variant="secondary" size="md" onClick={onExploreEvents}>
            <span>View All Events</span>
            <ArrowRightIcon className="h-4 w-4" />
          </Button>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className={`${MOTION_VARIANTS.fadeUp} flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/35 bg-red-500/10 px-5 py-4 text-sm text-red-200`}
          >
            <div className="flex items-center gap-2.5">
              <AlertCircleIcon className="h-5 w-5 shrink-0 text-red-400" />
              <span>{errorMessage}</span>
            </div>
            <Button variant="secondary" size="sm" onClick={() => void loadFeaturedEvents()}>
              Retry
            </Button>
          </div>
        ) : null}

        {isLoading ? (
          <div className="space-y-4">
            <p className="text-sm text-zinc-400">Loading featured upcoming events...</p>
            <div aria-hidden="true" className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((index) => (
                <div
                  key={index}
                  className="overflow-hidden rounded-2xl border border-white/10 bg-[#14141b]"
                >
                  <div className={`${MOTION_VARIANTS.shimmerSkeleton} h-56 bg-zinc-800/80`} />
                  <div className="space-y-3 p-5">
                    <div className={`${MOTION_VARIANTS.shimmerSkeleton} h-5 w-3/4 rounded bg-zinc-800`} />
                    <div className={`${MOTION_VARIANTS.shimmerSkeleton} h-4 w-1/2 rounded bg-zinc-800/70`} />
                    <div className={`${MOTION_VARIANTS.shimmerSkeleton} h-4 w-2/3 rounded bg-zinc-800/70`} />
                  </div>
                  <div className="flex items-center justify-between border-t border-dashed border-white/10 px-5 py-4">
                    <div className={`${MOTION_VARIANTS.shimmerSkeleton} h-6 w-20 rounded bg-zinc-800`} />
                    <div className={`${MOTION_VARIANTS.shimmerSkeleton} h-8 w-28 rounded-lg bg-zinc-800`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : featuredEvents.length === 0 ? (
          <div className={`${MOTION_VARIANTS.modalPanel} flex flex-col items-center rounded-3xl border border-dashed border-white/15 bg-[#121218]/90 px-6 py-16 text-center`}>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/25 bg-rose-500/10 text-rose-300">
              <TicketIcon className="h-7 w-7" />
            </div>
            <h3 className="mt-5 text-xl font-bold text-white">
              Upcoming Shows Are Being Scheduled
            </h3>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-400">
              No live upcoming events are published at the moment. Head to Event Discovery to filter
              upcoming releases or check back shortly.
            </p>
            <div className="mt-6">
              <Button variant="primary" size="md" onClick={onExploreEvents}>
                <span>Explore Event Directory</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredEvents.map((eventItem, index) => {
              const dateChip = formatShortDateChip(eventItem.dateTime);
              const isPast = new Date(eventItem.dateTime).getTime() <= referenceTime;
              const isSoldOut = eventItem.availableSeats <= 0;
              const categoryPhoto = getCategoryPhotography(eventItem.category);

              return (
                <div
                  key={eventItem.id}
                  style={getStaggerStyle(index, 85)}
                  className={MOTION_VARIANTS.cardStagger}
                >
                  <TiltCard maxTiltDeg={3.5} className="h-full">
                    <article
                      className={`${MOTION_VARIANTS.gradientBorder} group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-white/15 bg-[#13131b] shadow-xl shadow-black/40 transition duration-200 hover:-translate-y-1 hover:border-rose-400/45`}
                    >
                      <div>
                        <div className="relative h-56 overflow-hidden bg-zinc-900">
                          <img
                            src={categoryPhoto}
                            alt={`${eventItem.category} stage atmosphere for ${eventItem.name}`}
                            className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.07]"
                          />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#13131b] via-black/30 to-black/25"
                      />

                      <div className="absolute inset-x-4 top-4 flex items-start justify-between gap-2">
                        <div className="flex flex-col items-center rounded-xl border border-white/15 bg-black/65 px-2.5 py-1 text-center backdrop-blur-md">
                          <span className="text-[10px] font-bold tracking-wider text-rose-300">
                            {dateChip.month}
                          </span>
                          <span className="text-sm font-extrabold leading-tight text-white">
                            {dateChip.day}
                          </span>
                        </div>

                        {isPast ? (
                          <Badge variant="neutral">Event Started</Badge>
                        ) : isSoldOut ? (
                          <Badge variant="danger">Sold Out</Badge>
                        ) : eventItem.availableSeats <= 10 ? (
                          <Badge variant="warning">Only {eventItem.availableSeats} left</Badge>
                        ) : (
                          <Badge variant="success">{eventItem.availableSeats} seats left</Badge>
                        )}
                      </div>

                      <div className="absolute inset-x-4 bottom-3 flex items-center justify-between gap-2">
                        <Badge variant="brand">{eventItem.category}</Badge>
                        <span className="rounded-md border border-white/15 bg-black/55 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-zinc-300 backdrop-blur-sm">
                          {eventItem.eventCode}
                        </span>
                      </div>
                    </div>

                    <div className="p-5 pb-4">
                      <h3 className="text-xl font-bold leading-snug tracking-tight text-white transition group-hover:text-rose-200">
                        {eventItem.name}
                      </h3>

                      <dl className="mt-3.5 space-y-2 text-xs text-zinc-300 sm:text-sm">
                        <div className="flex items-center gap-2">
                          <CalendarIcon className="h-4 w-4 shrink-0 text-rose-400" />
                          <dd className="truncate">{formatDateTime(eventItem.dateTime)}</dd>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPinIcon className="h-4 w-4 shrink-0 text-amber-400" />
                          <dd className="truncate font-medium text-zinc-100">
                            {formatVenueWithCity(eventItem.venue, eventItem.city)}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  {/* Ticket-stub perforated divider */}
                  <div className="relative flex items-center justify-between gap-3 border-t border-dashed border-white/15 bg-black/30 px-5 py-4">
                    <span
                      aria-hidden="true"
                      className="absolute -left-2.5 -top-2.5 h-5 w-5 rounded-full border-r border-white/15 bg-[#09090d]"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -right-2.5 -top-2.5 h-5 w-5 rounded-full border-l border-white/15 bg-[#09090d]"
                    />

                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                        Ticket Price
                      </p>
                      <p className="text-xl font-extrabold text-white">
                        {formatInr(eventItem.price)}
                      </p>
                    </div>

                    <Button
                      variant={isPast || isSoldOut ? 'secondary' : 'primary'}
                      size="sm"
                      magnetic={!isPast && !isSoldOut}
                      onClick={() => setSelectedEvent(eventItem)}
                    >
                      <span>{isPast || isSoldOut ? 'View Event' : 'View & Book'}</span>
                      <ArrowRightIcon className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </Button>
                  </div>
                    </article>
                  </TiltCard>
                </div>
              );
            })}
          </div>
        )}
        </section>
      </ScrollReveal>

      <SectionSeparator />

      {/* 4. Why StagePass? — Editorial Benefits Showcase */}
      <ScrollReveal delayMs={50}>
        <section
          id="why-stagepass"
          aria-labelledby="why-stagepass-heading"
          className="grid gap-10 rounded-3xl border border-white/10 bg-[#111118] p-6 shadow-xl sm:p-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start"
        >
        <div className="space-y-5 lg:sticky lg:top-24">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              Why StagePass?
            </p>
            <h2
              id="why-stagepass-heading"
              className="mt-1.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl"
            >
              Built Around Trust, Not Fine Print.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-300 sm:text-base">
              Every reservation on StagePass runs on verified seat availability and clear booking
              terms—no hidden checkout surprises, no oversold seats, and seamless self-service
              cancellations before curtain.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0b0b10] p-4 text-xs text-zinc-300">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
              StagePass Guarantee
            </p>
            <ul className="mt-2.5 space-y-1.5">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span>Atomic inventory verification on every seat</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                <span>Ticket price snapshot locked cleanly at purchase</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                <span>Pre-event seat restoration without hidden deductions</span>
              </li>
            </ul>
          </div>

          <div>
            <Button variant="outline" size="md" onClick={onExploreEvents}>
              <span>Browse Verified Upcoming Events</span>
              <ArrowRightIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="divide-y divide-white/10 border-t border-white/10 lg:border-t-0">
          {TRUST_PILLARS.map((pillar, index) => {
            const IconComponent = pillar.icon;
            return (
              <div
                key={pillar.id}
                style={getStaggerStyle(index, 70)}
                className={`${MOTION_VARIANTS.cardStagger} group flex items-start gap-4 py-5 transition duration-200 hover:translate-x-1 first:pt-0 last:pb-0`}
              >
                <span
                  className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105 ${pillar.accentClass}`}
                >
                  <IconComponent className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-xs font-bold text-zinc-500">{pillar.code}</span>
                    <h3 className="text-base font-bold text-white">{pillar.title}</h3>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                    {pillar.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
        </section>
      </ScrollReveal>

      {/* 5. How It Works — Visually Connected Three-Step Journey */}
      <ScrollReveal delayMs={60}>
        <section
          id="how-it-works"
          aria-labelledby="how-it-works-heading"
          className="space-y-8"
        >
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-rose-400">
            How It Works
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-1.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
          >
            From Discovery to Curtain Call in Three Steps
          </h2>
        </div>

        <div className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[16%] right-[16%] top-11 hidden h-px bg-gradient-to-r from-rose-500/60 via-amber-400/50 to-emerald-400/60 md:block"
          />

          <ol className="relative grid gap-6 md:grid-cols-3">
            {STEPS.map((step, index) => {
              const StepIcon = step.icon;
              return (
                <li
                  key={step.number}
                  style={getStaggerStyle(index, 90)}
                  className={`${MOTION_VARIANTS.cardStagger} ${MOTION_VARIANTS.interactiveCard} relative flex flex-col justify-between rounded-2xl border border-white/10 bg-[#14141b] p-6 hover:border-rose-400/35`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`relative z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border font-mono text-sm font-extrabold ${step.badgeClass}`}
                      >
                        {step.number}
                      </span>

                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-zinc-300">
                        <StepIcon className="h-4 w-4" />
                      </span>
                    </div>

                    <h3 className="mt-5 text-lg font-bold tracking-tight text-white">
                      {step.heading}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-400">{step.description}</p>
                  </div>

                  {index < STEPS.length - 1 ? (
                    <div
                      aria-hidden="true"
                      className="mt-4 hidden items-center gap-1.5 text-[11px] font-medium text-zinc-500 md:flex"
                    >
                      <span>Next step</span>
                      <ArrowRightIcon className="h-3 w-3 text-rose-400/80" />
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </div>
        </section>
      </ScrollReveal>

      {/* 6. Closing CTA — Framed Stage Curtain Call */}
      <ScrollReveal delayMs={80}>
        <section
          aria-labelledby="closing-cta-heading"
          className="group relative overflow-hidden rounded-3xl border border-white/15 bg-[#111118] px-6 py-14 text-center shadow-2xl sm:px-12 sm:py-16"
        >
          <img
            src={heroStageImage}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-20 transition-transform duration-700 group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0b10] via-[#0d0d14]/85 to-[#0b0b10]"
          />

          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-rose-200">
              StagePass Box Office
            </span>
            <h2
              id="closing-cta-heading"
              className="mx-auto mt-4 max-w-2xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
            >
              Your Next Great Experience Starts Here.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              Find your next event and make every moment count.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Button variant="primary" size="lg" magnetic onClick={onExploreEvents}>
                <span>Explore Events</span>
                <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Button>
              {session ? (
                <Button variant="secondary" size="lg" onClick={onOpenBookings}>
                  <span>Go to My Bookings</span>
                </Button>
              ) : (
                <Button variant="secondary" size="lg" onClick={() => onOpenAuth('register')}>
                  <span>Create Free Account</span>
                </Button>
              )}
            </div>
          </div>
        </section>
      </ScrollReveal>

      <EventDetailModal
        key={selectedEvent?.id ?? 'closed'}
        event={selectedEvent}
        isAuthenticated={isAuthenticated}
        isPastEvent={
          selectedEvent ? new Date(selectedEvent.dateTime).getTime() <= referenceTime : false
        }
        onClose={() => setSelectedEvent(null)}
        onBook={handleBookFromModal}
        onRequestSignIn={() => onOpenAuth('login')}
      />
    </div>
  );
}
