import { useState, type FormEvent } from 'react';
import type { BookTicketsResult } from '../services/bookingApi';
import type { EventItem } from '../services/eventApi';
import { formatDateTime, formatInr, formatVenueWithCity } from '../utils/format';
import { MOTION_VARIANTS } from '../utils/motion';
import { playUiSound } from '../utils/sound';
import { DigitalTicketPass, type DigitalTicketDetails } from './DigitalTicketPass';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { EventPoster } from './ui/EventPoster';
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  MapPinIcon,
  ShieldIcon,
  TicketIcon,
} from './ui/Icons';
import { Modal } from './ui/Modal';

interface EventDetailModalProps {
  event: EventItem | null;
  isAuthenticated: boolean;
  isPastEvent: boolean;
  onClose: () => void;
  onBook: (eventId: string, tickets: number) => Promise<BookTicketsResult | void>;
  onRequestSignIn: () => void;
}

export function EventDetailModal({
  event,
  isAuthenticated,
  isPastEvent,
  onClose,
  onBook,
  onRequestSignIn,
}: EventDetailModalProps) {
  const [ticketsInput, setTicketsInput] = useState('1');
  const [isBooking, setIsBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);
  const [confirmedPass, setConfirmedPass] = useState<DigitalTicketDetails | null>(null);
  const [activeInfoTab, setActiveInfoTab] = useState<'overview' | 'schedule'>('overview');

  if (!event) {
    return null;
  }

  const parsedTickets = Number(ticketsInput);
  const isSoldOut = event.availableSeats <= 0;
  const isValidTickets =
    ticketsInput.trim() !== '' &&
    Number.isInteger(parsedTickets) &&
    parsedTickets >= 1 &&
    parsedTickets <= event.availableSeats;

  const totalPrice = isValidTickets
    ? Math.round(parsedTickets * event.price * 100) / 100
    : 0;

  function stepTickets(delta: number) {
    playUiSound('tap');
    const base = Number.isInteger(parsedTickets) && parsedTickets >= 1 ? parsedTickets : 1;
    const next = Math.min(Math.max(1, base + delta), Math.max(1, event!.availableSeats));
    setTicketsInput(String(next));
    setBookingError(null);
  }

  async function handleConfirmBooking(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (!event || !isAuthenticated || !isValidTickets || isPastEvent || isSoldOut) {
      return;
    }

    const requestedTickets = parsedTickets;
    const computedTotal = totalPrice;

    setBookingError(null);
    setBookingSuccess(null);
    setIsBooking(true);

    try {
      const result = await onBook(event.id, requestedTickets);
      playUiSound('success');
      setBookingSuccess(
        `Confirmed ${requestedTickets} ticket${requestedTickets === 1 ? '' : 's'} for "${event.name}".`,
      );
      setConfirmedPass({
        bookingId: result?.booking?.id,
        eventName: event.name,
        eventCode: event.eventCode,
        venue: event.venue,
        city: event.city,
        dateTime: event.dateTime,
        tickets: result?.booking?.tickets ?? requestedTickets,
        totalPrice: result?.booking?.totalPrice ?? computedTotal,
        status: result?.booking?.status === 'cancelled' ? 'cancelled' : 'confirmed',
      });
      setTicketsInput('1');
    } catch (error) {
      playUiSound('error');
      setBookingError(error instanceof Error ? error.message : 'Failed to book tickets.');
    } finally {
      setIsBooking(false);
    }
  }

  return (
    <Modal isOpen={true} onClose={onClose} title={event.name} maxWidthClass="max-w-2xl">
      <div>
        <EventPoster
          category={event.category}
          eventCode={event.eventCode}
          dateTime={event.dateTime}
          aspect="compact"
          showEventCode={false}
          topRightBadge={
            isPastEvent ? (
              <Badge variant="neutral">Event Started</Badge>
            ) : isSoldOut ? (
              <Badge variant="danger">Sold Out</Badge>
            ) : (
              <Badge variant="success">{event.availableSeats} seats left</Badge>
            )
          }
        />

        <div className="grid gap-5 p-4 sm:p-6 md:grid-cols-12">
          <div className="min-w-0 space-y-4 md:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="brand">{event.category}</Badge>
                <span className="font-mono text-xs text-zinc-400">{event.eventCode}</span>
              </div>
              <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white">
                {event.name}
              </h2>
            </div>

            <dl className="space-y-3 rounded-2xl border border-white/10 bg-zinc-950/75 p-4 text-sm text-zinc-200">
              <div className="flex items-start gap-3">
                <CalendarIcon className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <div>
                  <dt className="text-xs font-medium text-zinc-400">Date &amp; Time</dt>
                  <dd className="font-semibold text-white">{formatDateTime(event.dateTime)}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <dt className="text-xs font-medium text-zinc-400">Venue &amp; City</dt>
                  <dd className="font-semibold text-white">
                    {formatVenueWithCity(event.venue, event.city)}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <TicketIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <div>
                  <dt className="text-xs font-medium text-zinc-400">Seat Inventory</dt>
                  <dd className="font-semibold text-white">
                    {event.availableSeats} seats available
                  </dd>
                </div>
              </div>
            </dl>

            <div className="space-y-3">
              <div
                role="tablist"
                aria-label="Event details sections"
                className="inline-flex rounded-xl border border-white/10 bg-zinc-950/90 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeInfoTab === 'overview'}
                  onClick={() => {
                    playUiSound('select');
                    setActiveInfoTab('overview');
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150 ${
                    activeInfoTab === 'overview'
                      ? 'bg-rose-500 text-white shadow-sm'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  Overview
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeInfoTab === 'schedule'}
                  onClick={() => {
                    playUiSound('select');
                    setActiveInfoTab('schedule');
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150 ${
                    activeInfoTab === 'schedule'
                      ? 'bg-rose-500 text-white shadow-sm'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  Schedule &amp; Policy
                </button>
              </div>

              {activeInfoTab === 'overview' ? (
                <div key="overview" className={MOTION_VARIANTS.pageEnter}>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    About This Experience
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                    {event.description?.trim() ? (
                      event.description
                    ) : (
                      <>
                        Join this live <span className="font-medium text-white">{event.category}</span>{' '}
                        event hosted at{' '}
                        <span className="font-medium text-white">
                          {formatVenueWithCity(event.venue, event.city)}
                        </span>
                        . Every reservation uses atomic transaction locking to guarantee authentic seat
                        availability with transparent pricing and pre-event cancellation flexibility.
                      </>
                    )}
                  </p>
                </div>
              ) : (
                <ol
                  key="schedule"
                  className={`${MOTION_VARIANTS.pageEnter} space-y-3 border-l border-rose-500/35 pl-4 text-xs text-zinc-300`}
                >
                  <li className="relative">
                    <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-rose-400" />
                    <p className="font-semibold text-white">Scheduled Event Start</p>
                    <p className="mt-0.5 text-zinc-400">{formatDateTime(event.dateTime)}</p>
                  </li>
                  <li className="relative">
                    <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <p className="font-semibold text-white">Venue Location</p>
                    <p className="mt-0.5 text-zinc-400">
                      {formatVenueWithCity(event.venue, event.city)} · Code {event.eventCode}
                    </p>
                  </li>
                  <li className="relative">
                    <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    <p className="font-semibold text-white">Cancellation Window</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-zinc-400">
                      <ClockIcon className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span>
                        {isPastEvent
                          ? 'Event start time reached — booking and online cancellation closed.'
                          : 'Eligible for full seat restoration before scheduled event start.'}
                      </span>
                    </p>
                  </li>
                </ol>
              )}
            </div>
          </div>

          <div className="min-w-0 flex flex-col justify-between rounded-2xl border border-white/10 bg-zinc-950/90 p-4 sm:p-5 md:col-span-5">
            <form onSubmit={handleConfirmBooking} noValidate className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-white/10 pb-3.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Booking Summary
                </span>
                <span className="text-xl font-extrabold text-white">
                  {formatInr(event.price)}
                  <span className="text-xs font-normal text-zinc-400"> / ticket</span>
                </span>
              </div>

              {bookingError ? (
                <div
                  role="alert"
                  className={`${MOTION_VARIANTS.fadeUp} flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-200`}
                >
                  <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{bookingError}</span>
                </div>
              ) : null}

              {bookingSuccess ? (
                <div
                  role="status"
                  className={`${MOTION_VARIANTS.fadeUp} flex items-start gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-200`}
                >
                  <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{bookingSuccess}</span>
                </div>
              ) : null}

              <div>
                <label
                  htmlFor={`modal-tickets-${event.id}`}
                  className="block text-xs font-semibold text-zinc-300"
                >
                  Ticket Quantity
                </label>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease ticket quantity"
                    disabled={isPastEvent || isSoldOut || !isAuthenticated || parsedTickets <= 1}
                    onClick={() => stepTickets(-1)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-zinc-900 text-base font-bold text-white transition duration-150 hover:bg-zinc-800 active:scale-90 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    -
                  </button>
                  <input
                    id={`modal-tickets-${event.id}`}
                    aria-label={`Tickets to book for ${event.name}`}
                    type="number"
                    min="1"
                    max={Math.max(1, event.availableSeats)}
                    step="1"
                    value={ticketsInput}
                    disabled={isPastEvent || isSoldOut || !isAuthenticated}
                    onChange={(e) => {
                      setTicketsInput(e.target.value);
                      setBookingError(null);
                    }}
                    className="h-10 w-full rounded-xl border border-white/15 bg-zinc-900 px-3 text-center text-sm font-bold text-white focus:border-rose-400 focus:outline-none disabled:opacity-40"
                  />
                  <button
                    type="button"
                    aria-label="Increase ticket quantity"
                    disabled={
                      isPastEvent ||
                      isSoldOut ||
                      !isAuthenticated ||
                      parsedTickets >= event.availableSeats
                    }
                    onClick={() => stepTickets(1)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-zinc-900 text-base font-bold text-white transition duration-150 hover:bg-zinc-800 active:scale-90 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>

              <dl className="space-y-2 rounded-xl border border-white/10 bg-[#121218] p-3.5 text-xs">
                <div className="flex justify-between text-zinc-400">
                  <dt>Ticket price × {isValidTickets ? parsedTickets : 0}</dt>
                  <dd className="font-medium text-zinc-200">{formatInr(totalPrice)}</dd>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <dt>Booking fee</dt>
                  <dd className="font-medium text-emerald-300">Free</dd>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-bold text-white">
                  <dt>Total Price</dt>
                  <dd
                    key={isSoldOut || !isValidTickets ? 'invalid' : totalPrice}
                    className={`${MOTION_VARIANTS.valuePop} text-rose-300`}
                  >
                    {isSoldOut || !isValidTickets ? '—' : formatInr(totalPrice)}
                  </dd>
                </div>
              </dl>

              {isAuthenticated ? (
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  magnetic={!isBooking && !isPastEvent && !isSoldOut && isValidTickets}
                  disabled={isBooking || isPastEvent || isSoldOut || !isValidTickets}
                  className={`w-full ${isBooking ? 'animate-pulse' : ''}`}
                >
                  {isPastEvent
                    ? 'Event Started — Booking Closed'
                    : isSoldOut
                      ? 'Sold Out — Book Tickets'
                      : isBooking
                        ? 'Booking...'
                        : 'Confirm & Book Tickets'}
                </Button>
              ) : (
                <div className="space-y-2.5">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    disabled={isPastEvent || isSoldOut}
                    onClick={() => {
                      onClose();
                      onRequestSignIn();
                    }}
                    className="w-full"
                  >
                    {isPastEvent
                      ? 'Event Started — Booking Closed'
                      : isSoldOut
                        ? 'Sold Out'
                        : 'Sign In to Book Tickets'}
                  </Button>
                  {!isPastEvent && !isSoldOut ? (
                    <p className="text-center text-[11px] text-zinc-400">
                      Authenticate to lock seats and receive instant pass confirmation.
                    </p>
                  ) : null}
                </div>
              )}
            </form>

            <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3 text-[11px] text-zinc-400">
              <ShieldIcon className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Protected by atomic MongoDB seat locking</span>
            </div>
          </div>

          {confirmedPass ? (
            <div className="min-w-0 md:col-span-12">
              <DigitalTicketPass ticket={confirmedPass} />
            </div>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
