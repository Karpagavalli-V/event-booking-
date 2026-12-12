import { useEffect, useState } from 'react';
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
}

const INITIAL_FILTERS: FilterFormState = {
  q: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export function EventDiscovery({ session, onBookingSuccess }: EventDiscoveryProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<FilterFormState>(INITIAL_FILTERS);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const isAuthenticated = session !== null;
  const isAdmin = session?.user.role === 'admin';
  const authToken = session?.token ?? '';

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
  }

  async function handleSubmitEvent(
    payload: EventPayload | EventUpdatePayload,
    editingId?: string,
  ) {
    setStatusMessage(null);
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
  }

  async function handleDeleteEvent(id: string) {
    setErrorMessage(null);
    setStatusMessage(null);
    await deleteEvent(id, authToken);
    setEvents((prev) => prev.filter((item) => item.id !== id));
    if (editingEvent?.id === id) {
      setEditingEvent(null);
    }
    setStatusMessage('Event deleted successfully.');
  }

  async function handleAddSeats(id: string, seats: number) {
    setErrorMessage(null);
    setStatusMessage(null);
    const updated = await addEventSeats(id, seats, authToken);
    setEvents((prev) => prev.map((item) => (item.id === id ? updated : item)));
    setStatusMessage(`Added ${seats} seats to "${updated.name}".`);
  }

  return (
    <section aria-label="Event Discovery" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Upcoming Events</h2>
          <p className="text-sm text-slate-400">
            Browse upcoming events, filter results, or reserve tickets.
          </p>
        </div>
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
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-300">
          Loading upcoming events...
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-400">
          No upcoming events match your search criteria.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
