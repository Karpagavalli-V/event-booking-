import type { EventItem } from '../services/eventApi';
import { formatDateTime, formatInr, formatVenueWithCity } from '../utils/format';
import { MOTION_VARIANTS } from '../utils/motion';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { EventPoster } from './ui/EventPoster';
import { ArrowRightIcon, CalendarIcon, MapPinIcon, TicketIcon } from './ui/Icons';
import { TiltCard } from './ui/MotionPrimitives';

interface EventCardProps {
  event: EventItem;
  variant?: 'grid' | 'featured';
  badgeLabel?: string;
  isPastEvent: boolean;
  onSelectEvent: (event: EventItem) => void;
}

function AvailabilityBadge({
  availableSeats,
  isPastEvent,
}: {
  availableSeats: number;
  isPastEvent: boolean;
}) {
  if (isPastEvent) {
    return <Badge variant="neutral">Event Started</Badge>;
  }
  if (availableSeats <= 0) {
    return <Badge variant="danger">Sold Out</Badge>;
  }
  if (availableSeats <= 10) {
    return <Badge variant="warning">Only {availableSeats} left</Badge>;
  }
  return <Badge variant="success">Available</Badge>;
}

export function EventCard({
  event,
  variant = 'grid',
  badgeLabel = 'Featured Event',
  isPastEvent,
  onSelectEvent,
}: EventCardProps) {
  const isSoldOut = event.availableSeats <= 0;
  const isActionDisabled = isPastEvent || isSoldOut;
  const venueDisplay = formatVenueWithCity(event.venue, event.city);

  const ctaLabel = isPastEvent
    ? 'Event Started — Booking Closed'
    : isSoldOut
      ? 'Sold Out'
      : variant === 'featured'
        ? 'Book Tickets'
        : 'Book Now';

  if (variant === 'featured') {
    return (
      <TiltCard maxTiltDeg={3} className="h-full">
        <article
          className={`${MOTION_VARIANTS.gradientBorder} group grid overflow-hidden rounded-2xl border border-white/15 bg-[#14141b] shadow-xl shadow-black/35 transition duration-300 will-change-transform hover:-translate-y-1 hover:border-rose-400/45 hover:shadow-2xl hover:shadow-black/55 md:grid-cols-[1.05fr_1fr]`}
        >
        <EventPoster
          category={event.category}
          eventCode={event.eventCode}
          dateTime={event.dateTime}
          aspect="hero"
          showEventCode={false}
          topRightBadge={
            <AvailabilityBadge availableSeats={event.availableSeats} isPastEvent={isPastEvent} />
          }
        />

        <div className="flex flex-col justify-between p-6 sm:p-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="brand">{badgeLabel}</Badge>
              <span className="font-mono text-xs text-zinc-400">{event.eventCode}</span>
            </div>

            <h3 className="mt-3 text-2xl font-extrabold tracking-tight text-white transition group-hover:text-rose-200">
              {event.name}
            </h3>

            {event.description ? (
              <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-zinc-400">
                {event.description}
              </p>
            ) : null}

            <dl className="mt-4 space-y-2.5 text-sm text-zinc-300">
              <div className="flex items-center gap-2.5">
                <CalendarIcon className="h-4 w-4 shrink-0 text-rose-400" />
                <dd>{formatDateTime(event.dateTime)}</dd>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPinIcon className="h-4 w-4 shrink-0 text-amber-400" />
                <dd className="font-medium text-zinc-100">{venueDisplay}</dd>
              </div>
              <div className="flex items-center gap-2.5">
                <TicketIcon className="h-4 w-4 shrink-0 text-emerald-400" />
                <dd>{event.availableSeats} seats remaining</dd>
              </div>
            </dl>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Tickets from
              </p>
              <p className="text-2xl font-extrabold text-white">{formatInr(event.price)}</p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button variant="secondary" size="md" onClick={() => onSelectEvent(event)}>
                View Details
              </Button>
              <Button
                variant="primary"
                size="md"
                magnetic={!isActionDisabled}
                disabled={isActionDisabled}
                onClick={() => onSelectEvent(event)}
              >
                <span>{ctaLabel}</span>
                {!isActionDisabled ? (
                  <ArrowRightIcon className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                ) : null}
              </Button>
            </div>
          </div>
        </div>
        </article>
      </TiltCard>
    );
  }

  return (
    <TiltCard maxTiltDeg={4} className="h-full">
      <article
        className={`${MOTION_VARIANTS.gradientBorder} group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#14141b] shadow-lg shadow-black/30 transition duration-300 will-change-transform hover:-translate-y-1 hover:border-rose-400/40 hover:shadow-2xl hover:shadow-black/55`}
      >
      <div>
        <EventPoster
          category={event.category}
          eventCode={event.eventCode}
          dateTime={event.dateTime}
          aspect="card"
          topRightBadge={
            <AvailabilityBadge availableSeats={event.availableSeats} isPastEvent={isPastEvent} />
          }
        />

        <div className="p-5 pb-3">
          <h3 className="text-lg font-bold leading-snug tracking-tight text-white transition group-hover:text-rose-200">
            {event.name}
          </h3>

          {event.description ? (
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-400">
              {event.description}
            </p>
          ) : null}

          <dl className="mt-3.5 space-y-2 text-xs text-zinc-300 sm:text-sm">
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-rose-400" />
              <dd className="truncate">{formatDateTime(event.dateTime)}</dd>
            </div>
            <div className="flex items-center gap-2">
              <MapPinIcon className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <dd className="truncate font-medium text-zinc-100">{venueDisplay}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="mt-2 border-t border-white/10 bg-black/20 px-5 py-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-lg font-extrabold text-white">{formatInr(event.price)}</p>
            <p className="text-xs font-medium text-zinc-400">{event.availableSeats} seats</p>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => onSelectEvent(event)}>
              View Details
            </Button>
            <Button
              variant="primary"
              size="sm"
              magnetic={!isActionDisabled}
              disabled={isActionDisabled}
              onClick={() => onSelectEvent(event)}
            >
              {ctaLabel}
            </Button>
          </div>
        </div>
      </div>
      </article>
    </TiltCard>
  );
}
