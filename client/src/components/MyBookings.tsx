import { useEffect, useState } from 'react';
import {
  cancelBooking,
  fetchMyBookings,
  type BookingItem,
} from '../services/bookingApi';
import { formatDateTime, formatInr } from '../utils/format';

interface MyBookingsProps {
  token: string;
  onBookingCancelled?: (eventId: string, availableSeats: number) => void;
}

function canCancelBooking(booking: BookingItem, referenceTime: number): boolean {
  if (booking.status !== 'confirmed' || !booking.event) {
    return false;
  }
  const eventTime = new Date(booking.event.dateTime).getTime();
  return !Number.isNaN(eventTime) && eventTime > referenceTime;
}

export function MyBookings({ token, onBookingCancelled }: MyBookingsProps) {
  const [renderedAt] = useState(() => Date.now());
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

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
  }, [token]);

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
      setErrorMessage(
        error instanceof Error ? error.message : 'Failed to cancel booking.',
      );
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <section aria-label="My Bookings" className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">My Bookings</h2>
        <p className="text-sm text-slate-400">
          Review your ticket bookings and cancel upcoming confirmed reservations.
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
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-300">
          Loading your bookings...
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-400">
          You have not booked any tickets yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {bookings.map((booking) => {
            const cancellable = canCancelBooking(booking, renderedAt);
            const isCancelling = cancellingId === booking.id;
            const isConfirmed = booking.status === 'confirmed';

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/75 p-5 shadow-md"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
                      {booking.event?.eventCode ?? booking.eventId}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        isConfirmed
                          ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                          : 'border border-slate-600 bg-slate-800 text-slate-300'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-semibold text-white">
                    {booking.event?.name ?? 'Event Unavailable'}
                  </h3>

                  <dl className="mt-3 space-y-1.5 text-sm text-slate-300">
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

                <div className="mt-4 border-t border-slate-800 pt-4">
                  <button
                    type="button"
                    disabled={!cancellable || isCancelling}
                    onClick={() => handleCancel(booking)}
                    className="w-full rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isCancelling ? 'Cancelling...' : 'Cancel Booking'}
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
