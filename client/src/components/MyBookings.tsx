import { useEffect, useState } from 'react';
import { ApiHttpError } from '../services/apiClient';
import {
  cancelBooking,
  fetchMyBookings,
  type BookingItem,
} from '../services/bookingApi';
import { formatDateTime, formatInr } from '../utils/format';
import { getStaggerStyle, MOTION_VARIANTS } from '../utils/motion';
import { playUiSound } from '../utils/sound';
import { DigitalTicketPass } from './DigitalTicketPass';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { ConfirmModal } from './ui/ConfirmModal';
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  MapPinIcon,
  QrCodeIcon,
  TicketIcon,
} from './ui/Icons';
import { Modal } from './ui/Modal';

interface MyBookingsProps {
  token: string;
  onBookingCancelled?: (eventId: string, availableSeats: number) => void;
  onSessionExpired?: () => void;
  onExploreEvents?: () => void;
  onNotify?: (kind: 'success' | 'error', text: string) => void;
}

type BookingFilterTab = 'all' | 'confirmed' | 'cancelled';

function canCancelBooking(booking: BookingItem, referenceTime: number): boolean {
  if (booking.status !== 'confirmed' || !booking.event) {
    return false;
  }
  const eventTime = new Date(booking.event.dateTime).getTime();
  return !Number.isNaN(eventTime) && eventTime > referenceTime;
}

export function MyBookings({
  token,
  onBookingCancelled,
  onSessionExpired,
  onExploreEvents,
  onNotify,
}: MyBookingsProps) {
  const [referenceTime, setReferenceTime] = useState(() => Date.now());
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [filterTab, setFilterTab] = useState<BookingFilterTab>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [confirmTarget, setConfirmTarget] = useState<BookingItem | null>(null);
  const [digitalPassBooking, setDigitalPassBooking] = useState<BookingItem | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setReferenceTime(Date.now());
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchMyBookings(token)
      .then((items) => {
        if (!cancelled) {
          setBookings(items);
          setErrorMessage(null);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          if (error instanceof ApiHttpError && error.status === 401) {
            onSessionExpired?.();
            return;
          }
          setErrorMessage(
            error instanceof Error ? error.message : 'Failed to load bookings.',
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
  }, [onSessionExpired, token]);

  async function handleConfirmCancel() {
    if (!confirmTarget) {
      return;
    }

    const booking = confirmTarget;
    setErrorMessage(null);
    setStatusMessage(null);
    setCancellingId(booking.id);

    try {
      const result = await cancelBooking(booking.id, token);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === booking.id
            ? {
                ...item,
                status: result.booking.status,
                cancelledAt: result.booking.cancelledAt,
              }
            : item,
        ),
      );
      const msg = `Booking cancelled (${booking.tickets} seat${booking.tickets === 1 ? '' : 's'} restored).`;
      setStatusMessage(msg);
      onNotify?.('success', msg);
      onBookingCancelled?.(booking.eventId, result.availableSeats);
      setConfirmTarget(null);
    } catch (error) {
      if (error instanceof ApiHttpError && error.status === 401) {
        setConfirmTarget(null);
        onSessionExpired?.();
        return;
      }
      const msg = error instanceof Error ? error.message : 'Failed to cancel booking.';
      setErrorMessage(msg);
      onNotify?.('error', msg);
      setConfirmTarget(null);
    } finally {
      setCancellingId(null);
    }
  }

  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;
  const cancelledCount = bookings.filter((b) => b.status === 'cancelled').length;
  const totalTickets = bookings
    .filter((b) => b.status === 'confirmed')
    .reduce((sum, b) => sum + b.tickets, 0);

  const visibleBookings =
    filterTab === 'all' ? bookings : bookings.filter((b) => b.status === filterTab);

  return (
    <section aria-label="My Bookings" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-3xl border border-white/10 bg-[#14141b] p-6 shadow-xl">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-rose-200">
            <TicketIcon className="h-3.5 w-3.5" />
            Digital Passes
          </span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white">My Bookings</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Manage upcoming passes, inspect price breakdowns, and cancel reservations before showtime.
          </p>
        </div>

        <dl className="flex flex-wrap gap-3">
          <div className="min-w-[92px] rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2 text-center">
            <dt className="text-[11px] font-medium text-zinc-400">Active Passes</dt>
            <dd className="text-lg font-extrabold text-emerald-300">{confirmedCount}</dd>
          </div>
          <div className="min-w-[92px] rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2 text-center">
            <dt className="text-[11px] font-medium text-zinc-400">Tickets Held</dt>
            <dd className="text-lg font-extrabold text-white">{totalTickets}</dd>
          </div>
          <div className="min-w-[92px] rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2 text-center">
            <dt className="text-[11px] font-medium text-zinc-400">Cancelled</dt>
            <dd className="text-lg font-extrabold text-zinc-400">{cancelledCount}</dd>
          </div>
        </dl>
      </div>

      {bookings.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `All (${bookings.length})` },
              { id: 'confirmed', label: `Confirmed (${confirmedCount})` },
              { id: 'cancelled', label: `Cancelled (${cancelledCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${
                filterTab === tab.id
                  ? 'scale-[1.03] border-rose-400 bg-rose-500/20 text-rose-200 shadow-sm shadow-rose-500/20'
                  : 'border-white/10 bg-[#14141b] text-zinc-300 hover:border-white/25 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      ) : null}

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
          <div className="rounded-xl border border-white/10 bg-[#14141b] p-4 text-center text-sm text-zinc-300">
            Loading your bookings...
          </div>
          <div aria-hidden="true" className="grid gap-4 md:grid-cols-2">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className={`${MOTION_VARIANTS.shimmerSkeleton} h-56 rounded-2xl border border-white/10 bg-[#14141b] p-5`}
              >
                <div className="h-4 w-28 rounded bg-zinc-800" />
                <div className="mt-4 h-6 w-2/3 rounded bg-zinc-800" />
                <div className="mt-5 space-y-2.5">
                  <div className="h-3.5 w-full rounded bg-zinc-800/70" />
                  <div className="h-3.5 w-4/5 rounded bg-zinc-800/70" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : visibleBookings.length === 0 ? (
        <div className={`${MOTION_VARIANTS.modalPanel} flex flex-col items-center rounded-3xl border border-dashed border-white/15 bg-[#14141b]/75 px-6 py-14 text-center`}>
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-zinc-900 text-rose-400">
            <TicketIcon className="h-7 w-7" />
          </div>
          <p className="mt-4 text-sm font-medium text-zinc-300">
            {bookings.length === 0
              ? 'You have not booked any tickets yet.'
              : `No ${filterTab} bookings found.`}
          </p>
          {bookings.length === 0 && onExploreEvents ? (
            <div className="mt-5">
              <Button variant="primary" size="md" onClick={onExploreEvents}>
                Explore Upcoming Events
              </Button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {visibleBookings.map((booking, index) => {
            const cancellable = canCancelBooking(booking, referenceTime);
            const isCancelling = cancellingId === booking.id;
            const isConfirmed = booking.status === 'confirmed';
            const cancelLabel = isCancelling
              ? 'Cancelling...'
              : booking.status === 'cancelled'
                ? 'Already Cancelled'
                : !booking.event
                  ? 'Event Unavailable'
                  : !cancellable
                    ? 'Event Started — Cannot Cancel'
                    : 'Cancel Booking';

            return (
              <article
                key={booking.id}
                style={getStaggerStyle(index, 70)}
                className={`${MOTION_VARIANTS.cardStagger} ${MOTION_VARIANTS.interactiveCard} relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#14141b] p-5 hover:border-white/25`}
              >
                <div
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-1 transition-colors duration-300 ${
                    isConfirmed ? 'bg-emerald-400' : 'bg-zinc-700'
                  }`}
                />

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="rounded-md border border-white/10 bg-zinc-950/90 px-2.5 py-0.5 font-mono text-xs text-zinc-300">
                      {booking.event?.eventCode ?? booking.eventId}
                    </span>
                    <Badge
                      variant={isConfirmed ? 'success' : 'neutral'}
                      className="capitalize transition-colors duration-200"
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${
                          isConfirmed ? 'bg-emerald-400' : 'bg-zinc-400'
                        }`}
                      />
                      {booking.status}
                    </Badge>
                  </div>

                  <h3 className="mt-3 text-lg font-extrabold tracking-tight text-white">
                    {booking.event?.name ?? 'Event Unavailable'}
                  </h3>

                  {booking.event ? (
                    <div className="mt-2.5 space-y-1.5 text-xs text-zinc-300 sm:text-sm">
                      <div className="flex items-center gap-2">
                        <MapPinIcon className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                        <span>{booking.event.venue}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                        <span>{formatDateTime(booking.event.dateTime)}</span>
                      </div>
                    </div>
                  ) : null}

                  <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-zinc-950/80 p-3.5 text-xs">
                    <div>
                      <dt className="text-zinc-400">Tickets</dt>
                      <dd className="mt-0.5 text-sm font-bold text-white">{booking.tickets}</dd>
                    </div>
                    <div className="text-right">
                      <dt className="text-zinc-400">Total Paid</dt>
                      <dd className="mt-0.5 text-sm font-extrabold text-emerald-300">
                        {formatInr(booking.totalPrice)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-400">Unit Price</dt>
                      <dd className="mt-0.5 font-medium text-zinc-200">
                        {formatInr(booking.pricePerTicket)}
                      </dd>
                    </div>
                    <div className="text-right">
                      <dt className="text-zinc-400">Booked On</dt>
                      <dd className="mt-0.5 font-medium text-zinc-200">
                        {formatDateTime(booking.bookedAt)}
                      </dd>
                    </div>
                  </dl>

                  {booking.cancelledAt ? (
                    <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-zinc-400">
                      <ClockIcon className="h-3.5 w-3.5" />
                      <span>Cancelled on {formatDateTime(booking.cancelledAt)}</span>
                    </p>
                  ) : null}
                </div>

                <div className="mt-5 space-y-2 border-t border-dashed border-white/15 pt-4">
                  {isConfirmed && booking.event ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        playUiSound('select');
                        setDigitalPassBooking(booking);
                      }}
                      className="w-full"
                    >
                      <QrCodeIcon className="h-3.5 w-3.5 text-emerald-300" />
                      <span>View Digital Pass</span>
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    disabled={!cancellable || isCancelling}
                    onClick={() => setConfirmTarget(booking)}
                    className="w-full"
                  >
                    {cancelLabel}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmModal
        isOpen={confirmTarget !== null}
        title="Cancel Booking?"
        description={
          confirmTarget
            ? `Are you sure you want to cancel your ${confirmTarget.tickets} ticket reservation for "${confirmTarget.event?.name ?? confirmTarget.eventId}"? Reserved seats will be released back to public inventory.`
            : ''
        }
        confirmLabel="Confirm Cancellation"
        cancelLabel="Keep Booking"
        confirmVariant="danger"
        isBusy={cancellingId !== null}
        onConfirm={handleConfirmCancel}
        onCancel={() => setConfirmTarget(null)}
      />

      <Modal
        isOpen={digitalPassBooking !== null}
        onClose={() => setDigitalPassBooking(null)}
        title="Digital Ticket Pass"
        maxWidthClass="max-w-xl"
      >
        {digitalPassBooking ? (
          <div>
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 pr-14 sm:px-6">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-widest text-rose-400">
                  Confirmed Entry Pass
                </p>
                <h3 className="truncate text-sm font-bold text-white sm:text-base">
                  {digitalPassBooking.event?.name ?? 'Booked Event'}
                </h3>
              </div>
            </div>
            <div className="p-4 sm:p-6">
              <DigitalTicketPass
                ticket={{
                  bookingId: digitalPassBooking.id,
                  eventName: digitalPassBooking.event?.name ?? 'Booked Event',
                  eventCode: digitalPassBooking.event?.eventCode ?? digitalPassBooking.eventId,
                  venue: digitalPassBooking.event?.venue ?? 'StagePass Venue',
                  dateTime: digitalPassBooking.event?.dateTime ?? digitalPassBooking.bookedAt,
                  tickets: digitalPassBooking.tickets,
                  totalPrice: digitalPassBooking.totalPrice,
                  status: digitalPassBooking.status,
                }}
              />
            </div>
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
