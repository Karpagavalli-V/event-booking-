import { useEffect, useState, type FormEvent } from 'react';
import type { EventItem } from '../services/eventApi';
import { formatDateTime, formatInr } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  isAuthenticated?: boolean;
  isAdmin: boolean;
  onBook?: (eventId: string, tickets: number) => Promise<void>;
  onEdit: (event: EventItem) => void;
  onDelete: (id: string) => Promise<void>;
  onAddSeats: (id: string, seats: number) => Promise<void>;
}

export function EventCard({
  event,
  isAuthenticated = false,
  isAdmin,
  onBook,
  onEdit,
  onDelete,
  onAddSeats,
}: EventCardProps) {
  const [referenceTime, setReferenceTime] = useState(() => Date.now());
  const [ticketsInput, setTicketsInput] = useState('1');
  const [seatsInput, setSeatsInput] = useState('');
  const [cardError, setCardError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setReferenceTime(Date.now());
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  const parsedTickets = Number(ticketsInput);
  const isPastEvent = new Date(event.dateTime).getTime() <= referenceTime;
  const isValidTicketCount =
    ticketsInput.trim() !== '' &&
    Number.isInteger(parsedTickets) &&
    parsedTickets >= 1 &&
    parsedTickets <= event.availableSeats;

  const estimatedTotal = isValidTicketCount
    ? Math.round(parsedTickets * event.price * 100) / 100
    : 0;

  async function handleBook(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (!onBook || !isAuthenticated || !isValidTicketCount || isPastEvent) {
      return;
    }

    setCardError(null);
    setIsBusy(true);
    try {
      await onBook(event.id, parsedTickets);
      setTicketsInput('1');
    } catch (error) {
      setCardError(error instanceof Error ? error.message : 'Failed to book tickets.');
    } finally {
      setIsBusy(false);
    }
  }

  async function handleAddSeats(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    setCardError(null);

    const parsedSeats = Number(seatsInput);
    if (seatsInput.trim() === '' || !Number.isInteger(parsedSeats) || parsedSeats <= 0) {
      setCardError('Enter a positive whole number of seats.');
      return;
    }

    setIsBusy(true);
    try {
      await onAddSeats(event.id, parsedSeats);
      setSeatsInput('');
    } catch (error) {
      setCardError(error instanceof Error ? error.message : 'Failed to add seats.');
    } finally {
      setIsBusy(false);
    }
  }

  async function handleDelete() {
    setCardError(null);
    setIsBusy(true);
    try {
      await onDelete(event.id);
    } catch (error) {
      setCardError(error instanceof Error ? error.message : 'Failed to delete event.');
      setIsBusy(false);
    }
  }

  const isLowSeats = !isPastEvent && event.availableSeats > 0 && event.availableSeats <= 10;

  return (
    <article className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-slate-900/75 p-5 shadow-xl shadow-black/25 backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:border-emerald-400/35 hover:shadow-emerald-950/30">
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-1 ${
          isPastEvent || event.availableSeats <= 0
            ? 'bg-slate-700'
            : isLowSeats
              ? 'bg-gradient-to-r from-amber-400 to-orange-400'
              : 'bg-gradient-to-r from-emerald-400 to-teal-400'
        }`}
      />
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="rounded-md border border-white/10 bg-slate-950/80 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-300">
            {event.eventCode}
          </span>
          <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
            {event.category}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-bold tracking-tight text-white transition group-hover:text-emerald-200">
          {event.name}
        </h3>

        <dl className="mt-3.5 space-y-2 rounded-xl border border-white/5 bg-slate-950/50 p-3 text-sm text-slate-300">
          <div className="flex justify-between gap-2">
            <dt className="text-slate-400">Venue</dt>
            <dd className="text-right font-medium text-slate-100">{event.venue}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-400">Date</dt>
            <dd className="text-right text-slate-200">{formatDateTime(event.dateTime)}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-400">Price</dt>
            <dd className="text-right font-bold text-emerald-300">
              {formatInr(event.price)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-white/5 pt-2">
            <dt className="text-slate-400">Availability</dt>
            <dd className="flex items-center gap-1.5 text-right font-semibold text-slate-100">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  event.availableSeats <= 0
                    ? 'bg-rose-400'
                    : isLowSeats
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-emerald-400'
                }`}
              />
              {event.availableSeats} seats
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 border-t border-dashed border-slate-700/80 pt-4 space-y-3">
        {cardError ? (
          <div
            role="alert"
            className="rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-200"
          >
            {cardError}
          </div>
        ) : null}

        <form onSubmit={handleBook} noValidate className="space-y-2">
          {isAuthenticated ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`book-tickets-${event.id}`}
                  className="text-xs font-medium text-slate-300"
                >
                  Tickets
                </label>
                <input
                  id={`book-tickets-${event.id}`}
                  aria-label={`Tickets to book for ${event.name}`}
                  type="number"
                  min="1"
                  max={Math.max(1, event.availableSeats)}
                  step="1"
                  value={ticketsInput}
                  disabled={event.availableSeats <= 0 || isPastEvent}
                  onChange={(e) => setTicketsInput(e.target.value)}
                  className="w-24 rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1.5 text-xs text-white focus:border-emerald-400 focus:outline-none disabled:opacity-50"
                />
              </div>

              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Total Price</span>
                <span className="font-semibold text-emerald-300">
                  {event.availableSeats > 0 && isValidTicketCount
                    ? formatInr(estimatedTotal)
                    : '—'}
                </span>
              </div>
            </>
          ) : null}

          <button
            type="submit"
            disabled={
              isBusy ||
              !isAuthenticated ||
              isPastEvent ||
              event.availableSeats <= 0 ||
              !isValidTicketCount
            }
            className="w-full rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-3 py-2.5 text-xs font-bold text-slate-950 shadow-md shadow-emerald-500/20 transition hover:from-emerald-300 hover:to-teal-300 disabled:cursor-not-allowed disabled:bg-none disabled:bg-slate-800 disabled:text-slate-400 disabled:shadow-none"
          >
            {isPastEvent
              ? 'Event Started — Booking Closed'
              : event.availableSeats <= 0
                ? 'Sold Out — Book Tickets'
                : isBusy
                  ? 'Booking...'
                  : 'Book Tickets'}
          </button>

          {!isAuthenticated && event.availableSeats > 0 && !isPastEvent ? (
            <p className="text-[11px] text-slate-400">Sign in to book tickets.</p>
          ) : null}
        </form>

        {isAdmin ? (
          <div className="border-t border-slate-800 pt-3 space-y-2.5">
            <form onSubmit={handleAddSeats} noValidate className="flex items-center gap-2">
              <label htmlFor={`add-seats-${event.id}`} className="sr-only">
                Seats to add for {event.name}
              </label>
              <input
                id={`add-seats-${event.id}`}
                type="number"
                min="1"
                step="1"
                value={seatsInput}
                onChange={(e) => setSeatsInput(e.target.value)}
                placeholder="+ Seats"
                className="w-24 rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isBusy}
                className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-60"
              >
                Add Seats
              </button>
            </form>

            {isConfirmingDelete ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleDelete}
                  className="flex-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
                >
                  {isBusy ? 'Deleting...' : 'Confirm Delete'}
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setIsConfirmingDelete(false)}
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 disabled:opacity-60"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onEdit(event)}
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 disabled:opacity-60"
                >
                  Edit
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setIsConfirmingDelete(true)}
                  className="flex-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-60"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </article>
  );
}
