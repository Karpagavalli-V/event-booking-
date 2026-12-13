import { useEffect, useState } from 'react';
import { ApiHttpError } from '../services/apiClient';
import type { LoginResult } from '../services/authApi';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  fetchUpcomingEvents,
  updateEvent,
  type EventItem,
  type EventPayload,
  type EventUpdatePayload,
} from '../services/eventApi';
import { formatDateTime, formatInr } from '../utils/format';
import { getStaggerStyle, MOTION_VARIANTS } from '../utils/motion';
import { EventForm } from './EventForm';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { ConfirmModal } from './ui/ConfirmModal';
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  DashboardIcon,
  EditIcon,
  MapPinIcon,
  PlusIcon,
  ShieldIcon,
  TrashIcon,
} from './ui/Icons';
import { AnimatedCounter } from './ui/MotionPrimitives';

interface AdminDashboardProps {
  session: LoginResult | null;
  onSessionExpired?: () => void;
  onNotify?: (kind: 'success' | 'error', text: string) => void;
}

export function AdminDashboard({
  session,
  onSessionExpired,
  onNotify,
}: AdminDashboardProps) {
  const isAdmin = session?.user.role === 'admin';
  const authToken = session?.token ?? '';

  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(isAdmin);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});
  const [busyEventId, setBusyEventId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) {
      return;
    }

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
            error instanceof Error ? error.message : 'Failed to load events.',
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
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <section
        aria-label="Admin Access Restricted"
        className="mx-auto max-w-xl rounded-3xl border border-red-500/30 bg-[#181216] p-8 text-center shadow-xl"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/15 text-red-300">
          <ShieldIcon className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-white">Administrator Access Required</h2>
        <p className="mt-2 text-sm text-zinc-300">
          Only authenticated users with an administrator role can view or manage events.
        </p>
      </section>
    );
  }

  function handleUnauthorized(error: unknown): boolean {
    if (error instanceof ApiHttpError && error.status === 401) {
      onSessionExpired?.();
      return true;
    }
    return false;
  }

  async function handleSubmitEvent(
    payload: EventPayload | EventUpdatePayload,
    editingId?: string,
  ) {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      if (editingId) {
        const updated = await updateEvent(editingId, payload, authToken);
        setEvents((prev) => prev.map((item) => (item.id === editingId ? updated : item)));
        setEditingEvent(null);
        setIsFormOpen(false);
        const msg = `Updated event "${updated.name}".`;
        setStatusMessage(msg);
        onNotify?.('success', msg);
        return;
      }

      const created = await createEvent(payload as EventPayload, authToken);
      setEvents((prev) =>
        [...prev, created].sort(
          (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime(),
        ),
      );
      setIsFormOpen(false);
      const msg = `Created event "${created.name}".`;
      setStatusMessage(msg);
      onNotify?.('success', msg);
    } catch (error) {
      if (handleUnauthorized(error)) {
        return;
      }
      throw error;
    }
  }

  async function handleAddSeats(eventItem: EventItem) {
    setErrorMessage(null);
    setStatusMessage(null);
    const rawValue = (seatInputs[eventItem.id] ?? '').trim();
    const parsedSeats = Number(rawValue);

    if (rawValue === '' || !Number.isInteger(parsedSeats) || parsedSeats <= 0) {
      setErrorMessage('Seats to add must be a positive whole number.');
      return;
    }

    setBusyEventId(eventItem.id);
    try {
      const updated = await addEventSeats(eventItem.id, parsedSeats, authToken);
      setEvents((prev) => prev.map((item) => (item.id === eventItem.id ? updated : item)));
      setSeatInputs((prev) => ({ ...prev, [eventItem.id]: '' }));
      const msg = `Added ${parsedSeats} seats to "${updated.name}".`;
      setStatusMessage(msg);
      onNotify?.('success', msg);
    } catch (error) {
      if (handleUnauthorized(error)) {
        return;
      }
      const msg = error instanceof Error ? error.message : 'Failed to add seats.';
      setErrorMessage(msg);
      onNotify?.('error', msg);
    } finally {
      setBusyEventId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) {
      return;
    }

    setErrorMessage(null);
    setStatusMessage(null);
    setBusyEventId(deleteTarget.id);

    try {
      await deleteEvent(deleteTarget.id, authToken);
      setEvents((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      if (editingEvent?.id === deleteTarget.id) {
        setEditingEvent(null);
        setIsFormOpen(false);
      }
      const msg = `Deleted event "${deleteTarget.name}".`;
      setStatusMessage(msg);
      onNotify?.('success', msg);
      setDeleteTarget(null);
    } catch (error) {
      if (handleUnauthorized(error)) {
        setDeleteTarget(null);
        return;
      }
      const msg = error instanceof Error ? error.message : 'Failed to delete event.';
      setErrorMessage(msg);
      onNotify?.('error', msg);
      setDeleteTarget(null);
    } finally {
      setBusyEventId(null);
    }
  }

  const totalSeats = events.reduce((sum, ev) => sum + Math.max(0, ev.availableSeats), 0);
  const lowCapacityCount = events.filter((ev) => ev.availableSeats <= 10).length;
  const avgPrice =
    events.length > 0
      ? Math.round(events.reduce((sum, ev) => sum + ev.price, 0) / events.length)
      : 0;

  return (
    <section aria-label="Admin Dashboard" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-500/20 bg-[#14141b] p-6 shadow-xl">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-200">
            <DashboardIcon className="h-3.5 w-3.5" />
            Admin Studio
          </span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white">
            Event Inventory &amp; Operations
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Create live listings, edit event metadata safely, replenish seats, and audit availability.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => {
            if (isFormOpen && !editingEvent) {
              setIsFormOpen(false);
            } else {
              setEditingEvent(null);
              setIsFormOpen(true);
            }
          }}
        >
          <PlusIcon className="h-4 w-4" />
          <span>{isFormOpen && !editingEvent ? 'Close Form' : 'New Event'}</span>
        </Button>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div
          style={getStaggerStyle(0, 60)}
          className={`${MOTION_VARIANTS.cardStagger} rounded-2xl border border-white/10 bg-[#14141b] p-5 transition-colors duration-200 hover:border-white/25`}
        >
          <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Upcoming Shows
          </dt>
          <dd className="mt-2 text-2xl font-extrabold text-white">
            <AnimatedCounter value={events.length} />
          </dd>
        </div>
        <div
          style={getStaggerStyle(1, 60)}
          className={`${MOTION_VARIANTS.cardStagger} rounded-2xl border border-white/10 bg-[#14141b] p-5 transition-colors duration-200 hover:border-white/25`}
        >
          <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Total Seats Open
          </dt>
          <dd className="mt-2 text-2xl font-extrabold text-emerald-300">
            <AnimatedCounter value={totalSeats} />
          </dd>
        </div>
        <div
          style={getStaggerStyle(2, 60)}
          className={`${MOTION_VARIANTS.cardStagger} rounded-2xl border border-white/10 bg-[#14141b] p-5 transition-colors duration-200 hover:border-white/25`}
        >
          <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Low / Sold-Out Alerts
          </dt>
          <dd className="mt-2 text-2xl font-extrabold text-amber-300">
            <AnimatedCounter value={lowCapacityCount} />
          </dd>
        </div>
        <div
          style={getStaggerStyle(3, 60)}
          className={`${MOTION_VARIANTS.cardStagger} rounded-2xl border border-white/10 bg-[#14141b] p-5 transition-colors duration-200 hover:border-white/25`}
        >
          <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Avg Ticket Price
          </dt>
          <dd className="mt-2 text-2xl font-extrabold text-white">{formatInr(avgPrice)}</dd>
        </div>
      </dl>

      {isFormOpen ? (
        <EventForm
          key={editingEvent?.id ?? 'create'}
          editingEvent={editingEvent}
          onSubmitEvent={handleSubmitEvent}
          onCancelEdit={() => {
            setEditingEvent(null);
            setIsFormOpen(false);
          }}
        />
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
        <div className="rounded-2xl border border-white/10 bg-[#14141b] p-8 text-center text-sm text-zinc-300">
          Loading event inventory...
        </div>
      ) : events.length === 0 ? (
        <div className={`${MOTION_VARIANTS.modalPanel} flex flex-col items-center rounded-3xl border border-dashed border-white/15 bg-[#14141b]/75 px-6 py-12 text-center`}>
          <p className="text-sm font-medium text-zinc-300">
            No upcoming events found in the box office.
          </p>
          <div className="mt-4">
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                setEditingEvent(null);
                setIsFormOpen(true);
              }}
            >
              Create First Event
            </Button>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#14141b] shadow-xl">
          <div className="hidden grid-cols-[1.4fr_1.1fr_0.8fr_auto] gap-4 border-b border-white/10 bg-zinc-950/60 px-5 py-3 text-xs font-bold uppercase tracking-wider text-zinc-400 lg:grid">
            <span>Event</span>
            <span>Schedule &amp; Venue</span>
            <span>Price &amp; Seats</span>
            <span className="text-right">Manage</span>
          </div>

          <div className="divide-y divide-white/10">
            {events.map((eventItem, index) => {
              const isRowBusy = busyEventId === eventItem.id;
              return (
                <article
                  key={eventItem.id}
                  style={getStaggerStyle(index, 45)}
                  className={`${MOTION_VARIANTS.cardStagger} grid gap-4 p-5 transition-colors duration-200 hover:bg-white/[0.03] lg:grid-cols-[1.4fr_1.1fr_0.8fr_auto] lg:items-center`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-white/10 bg-zinc-950 px-2 py-0.5 font-mono text-xs text-zinc-300">
                        {eventItem.eventCode}
                      </span>
                      <Badge variant="brand">{eventItem.category}</Badge>
                    </div>
                    <h3 className="mt-2 text-base font-bold text-white">{eventItem.name}</h3>
                  </div>

                  <div className="space-y-1.5 text-xs text-zinc-300 sm:text-sm">
                    <div className="flex items-center gap-2">
                      <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                      <span>{formatDateTime(eventItem.dateTime)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPinIcon className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span>{eventItem.venue}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 lg:block lg:space-y-1">
                    <p className="text-base font-extrabold text-white">
                      {formatInr(eventItem.price)}
                    </p>
                    <div>
                      <Badge
                        variant={
                          eventItem.availableSeats <= 0
                            ? 'danger'
                            : eventItem.availableSeats <= 10
                              ? 'warning'
                              : 'success'
                        }
                      >
                        {eventItem.availableSeats} seats
                      </Badge>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                    <div className="flex items-center gap-1.5">
                      <label htmlFor={`admin-seats-${eventItem.id}`} className="sr-only">
                        Seats to add for {eventItem.name}
                      </label>
                      <input
                        id={`admin-seats-${eventItem.id}`}
                        type="number"
                        min="1"
                        step="1"
                        placeholder="+ Seats"
                        value={seatInputs[eventItem.id] ?? ''}
                        onChange={(e) =>
                          setSeatInputs((prev) => ({
                            ...prev,
                            [eventItem.id]: e.target.value,
                          }))
                        }
                        className="w-20 rounded-lg border border-white/15 bg-zinc-950 px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 focus:border-rose-400 focus:outline-none"
                      />
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={isRowBusy}
                        onClick={() => void handleAddSeats(eventItem)}
                      >
                        Add Seats
                      </Button>
                    </div>

                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isRowBusy}
                      onClick={() => {
                        setEditingEvent(eventItem);
                        setIsFormOpen(true);
                      }}
                    >
                      <EditIcon className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isRowBusy}
                      onClick={() => setDeleteTarget(eventItem)}
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={deleteTarget !== null}
        title="Delete Event?"
        description={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.name}" (${deleteTarget.eventCode})? Events with active confirmed bookings cannot be deleted.`
            : ''
        }
        confirmLabel="Confirm Delete"
        cancelLabel="Cancel"
        confirmVariant="danger"
        isBusy={busyEventId !== null}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
