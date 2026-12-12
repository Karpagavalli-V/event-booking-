import { useEffect, useState } from 'react';
import { ApiHttpError } from '../services/apiClient';
import type { LoginResult } from '../services/authApi';
import { bookEventTickets } from '../services/bookingApi';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  fetchUpcomingEvents,
  searchEvents,
  updateEvent,
  type EventItem,
  type EventPayload,
  type EventUpdatePayload,
} from '../services/eventApi';
import { EventCard } from './EventCard';
import { EventFilters, type FilterFormState } from './EventFilters';
import { EventForm } from './EventForm';

interface EventDiscoveryProps {
  session: LoginResult | null;
  onBookingSuccess?: () => void;
  onSessionExpired?: () => void;
}

const INITIAL_FILTERS: FilterFormState = {
  q: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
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

export function EventDiscovery({
  session,
  onBookingSuccess,
  onSessionExpired,
}: EventDiscoveryProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<FilterFormState>(INITIAL_FILTERS);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const isAuthenticated = session !== null;
  const isAdmin = session?.user.role === 'admin';
  const authToken = session?.token ?? '';

  function notifyIfSessionExpired(error: unknown): boolean {
    if (error instanceof ApiHttpError && error.status === 401) {
      onSessionExpired?.();
      return true;
    }
    return false;
  }

  async function loadUpcoming() {
    setIsLoading(true);
    setErrorMessage(null);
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
  }, []);

  async function handleSearch() {
    const rangeError = validateFilterRanges(filters);
    if (rangeError) {
      setErrorMessage(rangeError);
      setStatusMessage(null);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const data = await searchEvents(filters);
      setEvents(data);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to search events.');
    } finally {
      setIsLoading(false);
    }
  }

  function handleReset() {
    setFilters(INITIAL_FILTERS);
    setStatusMessage(null);
    void loadUpcoming();
  }

  async function handleBookTickets(eventId: string, tickets: number) {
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
      setStatusMessage(
        `Booked ${tickets} ticket${tickets === 1 ? '' : 's'} for "${eventName}".`,
      );
      onBookingSuccess?.();
    } catch (error) {
      if (notifyIfSessionExpired(error)) {
        return;
      }
      throw error;
    }
  }

  async function handleSubmitEvent(
    payload: EventPayload | EventUpdatePayload,
    editingId?: string,
  ) {
    setStatusMessage(null);
    try {
      if (editingId) {
        const updated = await updateEvent(editingId, payload, authToken);
        setEvents((prev) => prev.map((item) => (item.id === editingId ? updated : item)));
        setEditingEvent(null);
        setStatusMessage(`Updated event "${updated.name}".`);
        return;
      }

      const created = await createEvent(payload as EventPayload, authToken);
      setEvents((prev) =>
        [...prev, created].sort(
          (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime(),
        ),
      );
      setStatusMessage(`Created event "${created.name}".`);
    } catch (error) {
      if (notifyIfSessionExpired(error)) {
        return;
      }
      throw error;
    }
  }

  async function handleDeleteEvent(id: string) {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await deleteEvent(id, authToken);
      setEvents((prev) => prev.filter((item) => item.id !== id));
      if (editingEvent?.id === id) {
        setEditingEvent(null);
      }
      setStatusMessage('Event deleted successfully.');
    } catch (error) {
      if (notifyIfSessionExpired(error)) {
        return;
      }
      throw error;
    }
  }

  async function handleAddSeats(id: string, seats: number) {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const updated = await addEventSeats(id, seats, authToken);
      setEvents((prev) => prev.map((item) => (item.id === id ? updated : item)));
      setStatusMessage(`Added ${seats} seats to "${updated.name}".`);
    } catch (error) {
      if (notifyIfSessionExpired(error)) {
        return;
      }
      throw error;
    }
  }

  const totalOpenSeats = events.reduce((sum, item) => sum + Math.max(0, item.availableSeats), 0);
  const categoryCount = new Set(events.map((item) => item.category.trim().toLowerCase())).size;

  return (
    <section aria-label="Event Discovery" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900/55 p-5 backdrop-blur-md">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            Box Office Showcase
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white">
            Upcoming Events
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Browse curated live shows, filter by date or budget, and reserve seats instantly.
          </p>
        </div>

        <dl className="flex flex-wrap gap-3">
          <div className="rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2 text-center min-w-[90px]">
            <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Events
            </dt>
            <dd className="text-lg font-bold text-white">{events.length}</dd>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2 text-center min-w-[90px]">
            <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Open Seats
            </dt>
            <dd className="text-lg font-bold text-emerald-300">{totalOpenSeats}</dd>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2 text-center min-w-[90px]">
            <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Categories
            </dt>
            <dd className="text-lg font-bold text-teal-300">{categoryCount}</dd>
          </div>
        </dl>
      </div>

      {isAdmin ? (
        <EventForm
          key={editingEvent?.id ?? 'create'}
          editingEvent={editingEvent}
          onSubmitEvent={handleSubmitEvent}
          onCancelEdit={() => setEditingEvent(null)}
        />
      ) : null}

      <EventFilters
        filters={filters}
        onChange={setFilters}
        onSearch={handleSearch}
        onReset={handleReset}
        isLoading={isLoading}
      />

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
            Loading upcoming events...
          </div>
          <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className="h-64 animate-pulse rounded-2xl border border-white/10 bg-slate-900/60 p-5"
              >
                <div className="h-4 w-24 rounded bg-slate-800" />
                <div className="mt-4 h-6 w-3/4 rounded bg-slate-800" />
                <div className="mt-5 space-y-2.5">
                  <div className="h-3.5 w-full rounded bg-slate-800/80" />
                  <div className="h-3.5 w-5/6 rounded bg-slate-800/80" />
                  <div className="h-3.5 w-2/3 rounded bg-slate-800/80" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/45 p-10 text-center">
          <p className="text-sm font-medium text-slate-300">
            No upcoming events match your search criteria.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              isAuthenticated={isAuthenticated}
              isAdmin={isAdmin}
              onBook={handleBookTickets}
              onEdit={setEditingEvent}
              onDelete={handleDeleteEvent}
              onAddSeats={handleAddSeats}
            />
          ))}
        </div>
      )}
    </section>
  );
}
