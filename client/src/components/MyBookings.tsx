import { useEffect, useState } from 'react';
import { ApiHttpError } from '../services/apiClient';
import {
  cancelBooking,
  fetchMyBookings,
  type BookingItem,
} from '../services/bookingApi';
import { formatDateTime, formatInr } from '../utils/format';

interface MyBookingsProps {
  token: string;
  onBookingCancelled?: (eventId: string, availableSeats: number) => void;
  onSessionExpired?: () => void;
}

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
}: MyBookingsProps) {
  const [referenceTime, setReferenceTime] = useState(() => Date.now());
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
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

  async function handleCancel(booking: BookingItem) {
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
      setStatusMessage(
        `Booking cancelled (${booking.tickets} seat${booking.tickets === 1 ? '' : 's'} restored).`,
      );
      onBookingCancelled?.(booking.eventId, result.availableSeats);
    } catch (error) {
      if (error instanceof ApiHttpError && error.status === 401) {
        onSessionExpired?.();
        return;
      }
      setErrorMessage(
        error instanceof Error ? error.message : 'Failed to cancel booking.',
      );
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <section aria-label="My Bookings" className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-slate-900/55 p-5 backdrop-blur-md">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
          Digital Passes
        </p>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white">My Bookings</h2>
        <p className="mt-1 text-sm text-slate-300">
          Review your confirmed passes, seat counts, and manage pre-event cancellations.
        </p>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          {errorMessage}
        </div>
      ) : null}

      {statusMessage ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
        >
          {statusMessage}
        </div>
      ) : null}

      {isLoading ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-white/10 bg-slate-900/50 p-4 text-center text-sm text-slate-300">
            Loading your bookings...
          </div>
          <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="h-52 animate-pulse rounded-2xl border border-white/10 bg-slate-900/60 p-5"
              >
                <div className="h-4 w-28 rounded bg-slate-800" />
                <div className="mt-4 h-6 w-2/3 rounded bg-slate-800" />
                <div className="mt-5 space-y-2.5">
                  <div className="h-3.5 w-full rounded bg-slate-800/80" />
                  <div className="h-3.5 w-4/5 rounded bg-slate-800/80" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/45 p-10 text-center text-sm text-slate-300">
          You have not booked any tickets yet.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {bookings.map((booking) => {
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
                className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-slate-900/75 p-5 shadow-xl shadow-black/25 backdrop-blur-sm"
              >
                <div
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-1 ${
                    isConfirmed
                      ? 'bg-gradient-to-r from-emerald-400 to-teal-400'
                      : 'bg-slate-700'
                  }`}
                />
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="rounded-md border border-white/10 bg-slate-950/80 px-2 py-0.5 font-mono text-xs text-slate-300">
                      {booking.event?.eventCode ?? booking.eventId}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        isConfirmed
                          ? 'border border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
                          : 'border border-slate-600 bg-slate-800 text-slate-300'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${
                          isConfirmed ? 'bg-emerald-400' : 'bg-slate-400'
                        }`}
                      />
                      {booking.status}
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-bold tracking-tight text-white">
                    {booking.event?.name ?? 'Event Unavailable'}
                  </h3>

                  <dl className="mt-3 space-y-2 rounded-xl border border-white/5 bg-slate-950/50 p-3 text-sm text-slate-300">
                    {booking.event ? (
                      <>
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-400">Venue</dt>
                          <dd className="text-right text-slate-200">{booking.event.venue}</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-400">Event Date</dt>
                          <dd className="text-right text-slate-200">
                            {formatDateTime(booking.event.dateTime)}
                          </dd>
                        </div>
                      </>
                    ) : null}
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-400">Tickets</dt>
                      <dd className="text-right font-medium text-white">{booking.tickets}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-400">Total Paid</dt>
                      <dd className="text-right font-semibold text-emerald-300">
                        {formatInr(booking.totalPrice)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-400">Booked On</dt>
                      <dd className="text-right text-slate-300">
                        {formatDateTime(booking.bookedAt)}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-4 border-t border-dashed border-slate-700/80 pt-4">
                  <button
                    type="button"
                    disabled={!cancellable || isCancelling}
                    onClick={() => handleCancel(booking)}
                    className="w-full rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {cancelLabel}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
