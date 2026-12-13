import { useEffect, useState, type FormEvent } from 'react';
import { ApiHttpError } from '../services/apiClient';
import type { LoginResult } from '../services/authApi';
import { bookEventTickets, type BookTicketsResult } from '../services/bookingApi';
import {
  fetchUpcomingEvents,
  searchEvents,
  type EventItem,
  type EventSearchFilters,
  type EventSortValue,
} from '../services/eventApi';
import { getStaggerStyle, MOTION_VARIANTS } from '../utils/motion';
import { DISCOVERY_CATEGORIES, DISCOVERY_CITIES } from '../utils/posters';
import { playUiSound } from '../utils/sound';
import { EventCard } from './EventCard';
import { EventCarousel } from './EventCarousel';
import { EventDetailModal } from './EventDetailModal';
import { EventFilters, type FilterFormState } from './EventFilters';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import {
  AnimatedCounter,
  ParallaxHeroLayer,
  ScrollReveal,
  SectionSeparator,
} from './ui/MotionPrimitives';
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CalendarIcon,
  CheckCircleIcon,
  MapPinIcon,
  SearchIcon,
  SparklesIcon,
  TicketIcon,
} from './ui/Icons';

interface EventDiscoveryProps {
  session: LoginResult | null;
  initialCategory?: string;
  focusSearchOnMount?: boolean;
  onBookingSuccess?: () => void;
  onRequestSignIn?: () => void;
  onSessionExpired?: () => void;
  onNotify?: (kind: 'success' | 'error', text: string) => void;
}

const PAGE_SIZE = 6;

const INITIAL_FILTERS: FilterFormState = {
  q: '',
  category: '',
  city: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
  sort: '',
};

function validateFilterRanges(filters: FilterFormState): string | null {
  const startDate = filters.startDate.trim();
  const endDate = filters.endDate.trim();
  if (startDate && endDate && startDate > endDate) {
    return 'Start date cannot be after end date.';
  }

  const rawMin = filters.minPrice.trim();
  const rawMax = filters.maxPrice.trim();
  if (rawMin && rawMax) {
    const minNum = Number(rawMin);
    const maxNum = Number(rawMax);
    if (Number.isFinite(minNum) && Number.isFinite(maxNum) && minNum > maxNum) {
      return 'Min price cannot exceed max price.';
    }
  }

  return null;
}

function hasAnyFilterActive(filters: FilterFormState): boolean {
  return Boolean(
    filters.q.trim() ||
      filters.category.trim() ||
      filters.city.trim() ||
      filters.startDate.trim() ||
      filters.endDate.trim() ||
      filters.minPrice.trim() ||
      filters.maxPrice.trim() ||
      (filters.sort && filters.sort !== 'date_asc'),
  );
}

function toSearchPayload(filters: FilterFormState): EventSearchFilters {
  const payload: EventSearchFilters = {};
  if (filters.q.trim()) {
    payload.q = filters.q.trim();
  }
  if (filters.category.trim()) {
    payload.category = filters.category.trim();
  }
  if (filters.city.trim()) {
    payload.city = filters.city.trim();
  }
  if (filters.startDate.trim()) {
    payload.startDate = filters.startDate.trim();
  }
  if (filters.endDate.trim()) {
    payload.endDate = filters.endDate.trim();
  }
  if (filters.minPrice.trim()) {
    payload.minPrice = filters.minPrice.trim();
  }
  if (filters.maxPrice.trim()) {
    payload.maxPrice = filters.maxPrice.trim();
  }
  if (filters.sort && filters.sort !== 'date_asc') {
    payload.sort = filters.sort;
  }
  return payload;
}

export function EventDiscovery({
  session,
  initialCategory = '',
  focusSearchOnMount = false,
  onBookingSuccess,
  onRequestSignIn,
  onSessionExpired,
  onNotify,
}: EventDiscoveryProps) {
  const normalizedInitialCategory = initialCategory.trim();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<FilterFormState>(() => ({
    ...INITIAL_FILTERS,
    category: normalizedInitialCategory,
  }));
  const [heroQuery, setHeroQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [referenceTime, setReferenceTime] = useState(() => Date.now());
  const [isLoading, setIsLoading] = useState(true);
  const [isFilterApplied, setIsFilterApplied] = useState(() =>
    Boolean(normalizedInitialCategory),
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const isAuthenticated = session !== null;
  const authToken = session?.token ?? '';

  useEffect(() => {
    const timer = setInterval(() => {
      setReferenceTime(Date.now());
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!focusSearchOnMount || typeof window === 'undefined') {
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      document.getElementById('hero-event-search')?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [focusSearchOnMount]);

  useEffect(() => {
    let cancelled = false;
    const loader = normalizedInitialCategory
      ? searchEvents({ category: normalizedInitialCategory })
      : fetchUpcomingEvents();

    loader
      .then((data) => {
        if (!cancelled) {
          setEvents(data);
          setErrorMessage(null);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Failed to load upcoming events.',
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
  }, [normalizedInitialCategory]);

  async function loadUpcoming() {
    setIsLoading(true);
    setErrorMessage(null);
    setIsFilterApplied(false);
    setVisibleCount(PAGE_SIZE);
    try {
      const data = await fetchUpcomingEvents();
      setEvents(data);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Failed to load upcoming events.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function executeSearch(nextFilters: FilterFormState, forceQuery = false) {
    const rangeError = validateFilterRanges(nextFilters);
    if (rangeError) {
      setErrorMessage(rangeError);
      setStatusMessage(null);
      return;
    }

    const active = hasAnyFilterActive(nextFilters);
    if (!active && !forceQuery) {
      await loadUpcoming();
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setStatusMessage(null);
    setIsFilterApplied(active);
    setVisibleCount(PAGE_SIZE);

    try {
      const data = await searchEvents(toSearchPayload(nextFilters));
      setEvents(data);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to search events.');
    } finally {
      setIsLoading(false);
    }
  }

  function handleHeroSearchSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const nextFilters = { ...filters, q: heroQuery };
    setFilters(nextFilters);
    void executeSearch(nextFilters, true);
  }

  function handleQuickCategorySelect(category: string) {
    playUiSound('select');
    const nextFilters = { ...filters, category };
    setFilters(nextFilters);
    void executeSearch(nextFilters);
  }

  function handleCitySelect(city: string) {
    playUiSound('select');
    const nextFilters = { ...filters, city };
    setFilters(nextFilters);
    void executeSearch(nextFilters);
  }

  function handleSortChange(sort: EventSortValue | '') {
    playUiSound('select');
    const nextFilters = { ...filters, sort };
    setFilters(nextFilters);
    void executeSearch(nextFilters, sort === 'date_asc');
  }

  function handleReset() {
    setFilters(INITIAL_FILTERS);
    setHeroQuery('');
    setStatusMessage(null);
    void loadUpcoming();
  }

  async function handleBookTickets(
    eventId: string,
    tickets: number,
  ): Promise<BookTicketsResult | void> {
    if (!authToken) {
      return;
    }
    setErrorMessage(null);
    setStatusMessage(null);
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
      const msg = `Booked ${tickets} ticket${tickets === 1 ? '' : 's'} for "${eventName}".`;
      setStatusMessage(msg);
      onNotify?.('success', msg);
      onBookingSuccess?.();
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

  const availableCategories = Array.from(
    new Set(events.map((item) => item.category.trim()).filter(Boolean)),
  );
  const flaggedFeatured = events.filter((item) => item.isFeatured);
  const flaggedTrending = events.filter((item) => item.isTrending);
  const hasCuratedShowcase = flaggedFeatured.length > 0 || flaggedTrending.length > 0;

  const featuredList = !isFilterApplied
    ? flaggedFeatured.length > 0
      ? flaggedFeatured.slice(0, 3)
      : events.length >= 2
        ? [events[0]!]
        : []
    : [];

  const trendingList = !isFilterApplied ? flaggedTrending.slice(0, 3) : [];
  const gridSource =
    !hasCuratedShowcase && !isFilterApplied && events.length >= 2 ? events.slice(1) : events;
  const visibleGridEvents = gridSource.slice(0, visibleCount);
  const hasMoreGridEvents = visibleGridEvents.length < gridSource.length;

  const totalOpenSeats = events.reduce((sum, item) => sum + Math.max(0, item.availableSeats), 0);
  const activeCityCount = new Set(
    events.map((item) => item.city?.trim()).filter(Boolean),
  ).size;

  return (
    <section aria-label="Event Discovery" className="space-y-10">
      {/* Hero Search Header */}
      <div className={`${MOTION_VARIANTS.pageEnter} relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#1b121b] via-[#13131b] to-[#101016] p-6 shadow-2xl shadow-black/40 sm:p-8 lg:p-10`}>
        <ParallaxHeroLayer className="pointer-events-none absolute inset-0" maxShiftPx={14}>
          <div
            aria-hidden="true"
            className={`absolute -top-20 right-10 h-56 w-56 rounded-full bg-rose-500/18 blur-3xl ${MOTION_VARIANTS.floatingAmbient}`}
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-20 left-8 h-48 w-48 rounded-full bg-amber-500/10 blur-3xl"
          />
        </ParallaxHeroLayer>
        <div className="relative z-10 grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-200">
              <SparklesIcon className="h-3.5 w-3.5" />
              StagePass Marketplace · Live Discovery
            </span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-[2.6rem]">
              Discover Experiences Worth Remembering
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              Explore live music, architecture summits, interactive workshops, sports classics, and
              comedy showcases across India with real-time seat locking.
            </p>

            <form
              onSubmit={handleHeroSearchSubmit}
              className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center"
            >
              <label htmlFor="hero-event-search" className="sr-only">
                Quick search upcoming events
              </label>
              <div className="relative flex-1">
                <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  id="hero-event-search"
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="Search by show name, venue, city, or category..."
                  className="w-full rounded-xl border border-white/15 bg-zinc-950/90 py-3 pl-10 pr-4 text-sm text-white placeholder-zinc-500 focus:border-rose-400 focus:outline-none focus:ring-1 focus:ring-rose-400"
                />
              </div>
              <Button type="submit" variant="primary" size="lg" magnetic disabled={isLoading}>
                Search Shows
              </Button>
            </form>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
            <div
              style={getStaggerStyle(0, 60)}
              className={`${MOTION_VARIANTS.cardStagger} rounded-2xl border border-white/10 bg-black/35 p-4 backdrop-blur-sm transition-colors duration-200 hover:border-white/20`}
            >
              <p className="text-xs font-medium text-zinc-400">Live Events</p>
              <p className="mt-1 text-2xl font-extrabold text-white">
                <AnimatedCounter value={events.length} />
              </p>
            </div>
            <div
              style={getStaggerStyle(1, 60)}
              className={`${MOTION_VARIANTS.cardStagger} rounded-2xl border border-white/10 bg-black/35 p-4 backdrop-blur-sm transition-colors duration-200 hover:border-white/20`}
            >
              <p className="text-xs font-medium text-zinc-400">Seats Open</p>
              <p className="mt-1 text-2xl font-extrabold text-rose-300">
                <AnimatedCounter value={totalOpenSeats} />
              </p>
            </div>
            <div
              style={getStaggerStyle(2, 60)}
              className={`${MOTION_VARIANTS.cardStagger} col-span-2 rounded-2xl border border-white/10 bg-black/35 p-4 backdrop-blur-sm transition-colors duration-200 hover:border-white/20 sm:col-span-1 lg:col-span-2`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <TicketIcon className="h-4 w-4" />
                <span>
                  {activeCityCount > 0
                    ? `${activeCityCount} Cities · Atomic Seat Locks`
                    : 'Atomic Seat Locks'}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                Real-time inventory prevents overselling across concurrent ticket checkouts.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Explore by Category */}
      <ScrollReveal delayMs={25}>
        <section aria-labelledby="discovery-categories-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="discovery-categories-heading"
              className="text-lg font-bold tracking-tight text-white sm:text-xl"
            >
              Explore by Category
            </h2>
            <p className="text-xs text-zinc-400">
              Jump straight into upcoming experiences tailored to your interests.
            </p>
          </div>
          {filters.category ? (
            <button
              type="button"
              onClick={() => handleQuickCategorySelect('')}
              className="text-xs font-semibold text-rose-300 hover:text-rose-200"
            >
              Clear category ({filters.category})
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {DISCOVERY_CATEGORIES.map((category, index) => {
            const isActive =
              filters.category.trim().toLowerCase() === category.filterValue.toLowerCase();
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={isActive}
                disabled={isLoading}
                style={getStaggerStyle(index, 45)}
                onClick={() => handleQuickCategorySelect(isActive ? '' : category.filterValue)}
                className={`${MOTION_VARIANTS.cardStagger} ${MOTION_VARIANTS.interactiveCard} group relative flex min-h-[124px] flex-col justify-end overflow-hidden rounded-2xl border text-left active:scale-[0.98] ${
                  isActive
                    ? 'scale-[1.01] border-rose-400 ring-2 ring-rose-400/35 shadow-rose-500/20'
                    : 'border-white/10 hover:border-white/30'
                }`}
              >
                <img
                  src={category.image}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#09090d] via-[#09090d]/60 to-black/20"
                />
                <div className="relative z-10 p-3.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-300">
                    {category.accentLabel}
                  </span>
                  <p className="mt-0.5 text-sm font-extrabold text-white">{category.title}</p>
                </div>
              </button>
            );
          })}
        </div>
        </section>
      </ScrollReveal>

      {/* Explore by City */}
      <section
        aria-labelledby="discovery-cities-heading"
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#121218] px-5 py-4"
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/25 bg-amber-500/10 text-amber-300">
            <MapPinIcon className="h-4 w-4" />
          </span>
          <div>
            <h2 id="discovery-cities-heading" className="text-sm font-bold text-white">
              Explore by City
            </h2>
            <p className="text-xs text-zinc-400">Browse events happening near top venues.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={!filters.city.trim()}
            disabled={isLoading}
            onClick={() => handleCitySelect('')}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
              !filters.city.trim()
                ? 'scale-[1.03] border-white bg-white text-zinc-950 shadow-sm'
                : 'border-white/15 bg-zinc-900 text-zinc-300 hover:border-white/30 hover:text-white'
            }`}
          >
            All Cities
          </button>
          {DISCOVERY_CITIES.map((city) => {
            const isSelected = filters.city.trim().toLowerCase() === city.toLowerCase();
            return (
              <button
                key={city}
                type="button"
                aria-pressed={isSelected}
                disabled={isLoading}
                onClick={() => handleCitySelect(isSelected ? '' : city)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                  isSelected
                    ? 'scale-[1.03] border-rose-400 bg-rose-500 text-white shadow-sm shadow-rose-500/25'
                    : 'border-white/15 bg-zinc-900 text-zinc-300 hover:border-white/30 hover:text-white'
                }`}
              >
                {city}
              </button>
            );
          })}
        </div>
      </section>

      {/* Filter & Sort Panel */}
      <EventFilters
        filters={filters}
        availableCategories={availableCategories}
        onChange={(next) => {
          setFilters(next);
          if (next.q !== heroQuery) {
            setHeroQuery(next.q);
          }
        }}
        onQuickCategorySelect={handleQuickCategorySelect}
        onSortChange={handleSortChange}
        onSearch={() => void executeSearch(filters, true)}
        onReset={handleReset}
        isLoading={isLoading}
      />

      {errorMessage ? (
        <div
          role="alert"
          className={`${MOTION_VARIANTS.fadeUp} flex items-center gap-2.5 rounded-2xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200`}
        >
          <AlertCircleIcon className="h-4 w-4 shrink-0 text-red-400" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {statusMessage ? (
        <div
          role="status"
          className={`${MOTION_VARIANTS.fadeUp} flex items-center gap-2.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200`}
        >
          <CheckCircleIcon className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{statusMessage}</span>
        </div>
      ) : null}

      {isLoading ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-white/10 bg-[#14141b] p-4 text-center text-sm font-medium text-zinc-300">
            Loading upcoming events...
          </div>
          <div aria-hidden="true" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <div
                key={index}
                className="overflow-hidden rounded-2xl border border-white/10 bg-[#14141b]"
              >
                <div className={`${MOTION_VARIANTS.shimmerSkeleton} h-44 bg-zinc-800/80`} />
                <div className="space-y-3 p-5">
                  <div className={`${MOTION_VARIANTS.shimmerSkeleton} h-5 w-3/4 rounded bg-zinc-800`} />
                  <div className={`${MOTION_VARIANTS.shimmerSkeleton} h-3.5 w-1/2 rounded bg-zinc-800/70`} />
                  <div className={`${MOTION_VARIANTS.shimmerSkeleton} h-3.5 w-2/3 rounded bg-zinc-800/70`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : events.length === 0 ? (
        <div className={`${MOTION_VARIANTS.modalPanel} flex flex-col items-center rounded-3xl border border-dashed border-white/15 bg-[#14141b]/75 px-6 py-14 text-center`}>
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-zinc-900 text-rose-400">
            <CalendarIcon className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-white">Nothing On Stage Right Now</h3>
          <p className="mt-1.5 max-w-md text-sm text-zinc-400">
            No upcoming events match your search criteria. Try broadening your city, dates, price
            range, or clearing active filters.
          </p>
          <div className="mt-5">
            <Button variant="secondary" size="md" onClick={handleReset}>
              Clear All Filters
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-10">
          {/* A. Featured Events */}
          {featuredList.length > 0 ? (
            <ScrollReveal delayMs={35}>
              <section aria-labelledby="discovery-featured-heading" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2
                      id="discovery-featured-heading"
                      className="text-lg font-bold tracking-tight text-white sm:text-xl"
                    >
                      Featured Spotlight
                    </h2>
                    <p className="text-xs text-zinc-400">Highlighted upcoming live shows</p>
                  </div>
                </div>

                <div className="grid gap-5">
                  {featuredList.map((featuredEvent, index) => (
                    <div
                      key={featuredEvent.id}
                      style={getStaggerStyle(index, 70)}
                      className={MOTION_VARIANTS.cardStagger}
                    >
                      <EventCard
                        event={featuredEvent}
                        variant="featured"
                        badgeLabel="Featured Event"
                        isPastEvent={new Date(featuredEvent.dateTime).getTime() <= referenceTime}
                        onSelectEvent={setSelectedEvent}
                      />
                    </div>
                  ))}
                </div>
              </section>
            </ScrollReveal>
          ) : null}

          {/* B. Trending / Curated Showcase Interactive Carousel */}
          {trendingList.length > 0 ? (
            <ScrollReveal delayMs={45}>
              <EventCarousel
                headingId="discovery-trending-heading"
                title="Trending Events"
                subtitle="Curated StagePass demo picks across categories"
                badge={<Badge variant="warning">Curated Demo Picks</Badge>}
                spotlightTag="Curated Spotlight"
                events={trendingList}
                referenceTime={referenceTime}
                onSelectEvent={setSelectedEvent}
              />
            </ScrollReveal>
          ) : null}

          <SectionSeparator />

          {/* C. Upcoming Events Marketplace Grid + Pagination */}
          <section aria-labelledby="discovery-upcoming-heading" className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
              <div>
                <h2
                  id="discovery-upcoming-heading"
                  className="text-xl font-bold tracking-tight text-white"
                >
                  Upcoming Events
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  {gridSource.length > 0
                    ? `Showing ${visibleGridEvents.length} of ${gridSource.length} events`
                    : 'No remaining cards'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-full border border-white/15 bg-zinc-900 px-3 py-1 text-xs font-semibold text-zinc-200">
                  {events.length} matching event{events.length === 1 ? '' : 's'}
                </span>
                {isFilterApplied ? (
                  <Button variant="secondary" size="sm" onClick={handleReset}>
                    Clear All Filters
                  </Button>
                ) : null}
              </div>
            </div>

            {visibleGridEvents.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {visibleGridEvents.map((event, index) => (
                  <div
                    key={event.id}
                    style={getStaggerStyle(index % PAGE_SIZE, 55)}
                    className={MOTION_VARIANTS.cardStagger}
                  >
                    <EventCard
                      event={event}
                      variant="grid"
                      isPastEvent={new Date(event.dateTime).getTime() <= referenceTime}
                      onSelectEvent={setSelectedEvent}
                    />
                  </div>
                ))}
              </div>
            ) : null}

            {hasMoreGridEvents ? (
              <div className="flex justify-center pt-2">
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                >
                  <span>
                    Load More Events ({gridSource.length - visibleGridEvents.length} remaining)
                  </span>
                  <ArrowRightIcon className="h-4 w-4" />
                </Button>
              </div>
            ) : null}
          </section>
        </div>
      )}

      <EventDetailModal
        key={selectedEvent?.id ?? 'closed'}
        event={selectedEvent}
        isAuthenticated={isAuthenticated}
        isPastEvent={
          selectedEvent ? new Date(selectedEvent.dateTime).getTime() <= referenceTime : false
        }
        onClose={() => setSelectedEvent(null)}
        onBook={handleBookTickets}
        onRequestSignIn={() => onRequestSignIn?.()}
      />
    </section>
  );
}
