import { useState, type FormEvent } from 'react';
import type { EventItem, EventPayload, EventUpdatePayload } from '../services/eventApi';
import { MOTION_VARIANTS } from '../utils/motion';
import { TextInputField } from './TextInputField';

interface EventFormProps {
  editingEvent: EventItem | null;
  onSubmitEvent: (
    payload: EventPayload | EventUpdatePayload,
    editingId?: string,
  ) => Promise<void>;
  onCancelEdit: () => void;
}

function toLocalDateTimeInput(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const offsetMinutes = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offsetMinutes * 60_000);
  return local.toISOString().slice(0, 16);
}

interface EventFormState {
  eventCode: string;
  name: string;
  venue: string;
  city: string;
  category: string;
  description: string;
  dateTime: string;
  price: string;
  availableSeats: string;
  seatAdjustment: string;
}

function buildInitialState(editingEvent: EventItem | null): EventFormState {
  if (!editingEvent) {
    return {
      eventCode: '',
      name: '',
      venue: '',
      city: '',
      category: '',
      description: '',
      dateTime: '',
      price: '',
      availableSeats: '',
      seatAdjustment: '',
    };
  }
  return {
    eventCode: editingEvent.eventCode,
    name: editingEvent.name,
    venue: editingEvent.venue,
    city: editingEvent.city ?? '',
    category: editingEvent.category,
    description: editingEvent.description ?? '',
    dateTime: toLocalDateTimeInput(editingEvent.dateTime),
    price: String(editingEvent.price),
    availableSeats: String(editingEvent.availableSeats),
    seatAdjustment: '',
  };
}

export function EventForm({ editingEvent, onSubmitEvent, onCancelEdit }: EventFormProps) {
  const [form, setForm] = useState<EventFormState>(() => buildInitialState(editingEvent));
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const eventCode = form.eventCode.trim().toUpperCase();
    const name = form.name.trim();
    const venue = form.venue.trim();
    const city = form.city.trim();
    const category = form.category.trim();
    const description = form.description.trim();
    const parsedDate = new Date(form.dateTime);
    const parsedPrice = Number(form.price);
    const parsedSeats = Number(form.availableSeats);

    if (eventCode.length < 2 || name.length < 2 || venue.length < 2 || category.length < 2) {
      setFormError('Event code, name, venue, and category must each be at least 2 characters.');
      return;
    }
    if (city.length > 100) {
      setFormError('City must be at most 100 characters.');
      return;
    }
    if (description.length > 1500) {
      setFormError('Description must be at most 1500 characters.');
      return;
    }
    if (!form.dateTime || Number.isNaN(parsedDate.getTime()) || parsedDate.getTime() <= Date.now()) {
      setFormError('Please provide a valid future event date and time.');
      return;
    }
    if (form.price.trim() === '' || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFormError('Ticket price must be a non-negative number.');
      return;
    }

    const baseMetadata = {
      eventCode,
      name,
      venue,
      ...(city ? { city } : {}),
      category,
      ...(description ? { description } : {}),
      dateTime: parsedDate.toISOString(),
      price: parsedPrice,
    };

    if (editingEvent) {
      const trimmedAdjustment = form.seatAdjustment.trim();
      let parsedAdjustment: number | undefined;
      if (trimmedAdjustment !== '') {
        parsedAdjustment = Number(trimmedAdjustment);
        if (!Number.isInteger(parsedAdjustment) || parsedAdjustment === 0) {
          setFormError('Seat adjustment must be a non-zero whole number.');
          return;
        }
      }

      setIsSubmitting(true);
      try {
        await onSubmitEvent(
          {
            ...baseMetadata,
            ...(parsedAdjustment !== undefined ? { seatAdjustment: parsedAdjustment } : {}),
          },
          editingEvent.id,
        );
      } catch (error) {
        setFormError(error instanceof Error ? error.message : 'Failed to save event.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (
      form.availableSeats.trim() === '' ||
      !Number.isInteger(parsedSeats) ||
      parsedSeats < 0
    ) {
      setFormError('Available seats must be a non-negative whole number.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmitEvent({
        ...baseMetadata,
        availableSeats: parsedSeats,
      });
      setForm(buildInitialState(null));
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Failed to save event.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={`${MOTION_VARIANTS.fadeUp} relative overflow-hidden rounded-2xl border border-amber-500/25 bg-[#14141b] p-6 shadow-xl`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-amber-400 via-rose-400 to-amber-500"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-200">
            Admin Studio
          </span>
          <h3 className="text-base font-bold text-white">
            {editingEvent ? 'Edit Event' : 'Create Event'}
          </h3>
        </div>
        <button
          type="button"
          onClick={onCancelEdit}
          className="text-xs font-medium text-zinc-300 underline hover:text-white"
        >
          {editingEvent ? 'Cancel Edit' : 'Close Form'}
        </button>
      </div>

      {formError ? (
        <div
          role="alert"
          className={`${MOTION_VARIANTS.fadeUp} mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200`}
        >
          {formError}
        </div>
      ) : null}

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <TextInputField
          id="event-code"
          label="Event Code"
          type="text"
          value={form.eventCode}
          onChange={(value) => setForm({ ...form, eventCode: value })}
          placeholder="EVT-2026-01"
        />
        <TextInputField
          id="event-name"
          label="Event Name"
          type="text"
          value={form.name}
          onChange={(value) => setForm({ ...form, name: value })}
          placeholder="Incubyte Tech Summit"
        />
        <TextInputField
          id="event-venue"
          label="Venue"
          type="text"
          value={form.venue}
          onChange={(value) => setForm({ ...form, venue: value })}
          placeholder="Bengaluru Hall"
        />
        <TextInputField
          id="event-city"
          label="City (Optional)"
          type="text"
          value={form.city}
          onChange={(value) => setForm({ ...form, city: value })}
          placeholder="Bengaluru"
        />
        <TextInputField
          id="event-category"
          label="Category"
          type="text"
          value={form.category}
          onChange={(value) => setForm({ ...form, category: value })}
          placeholder="Technology"
        />
        <TextInputField
          id="event-datetime"
          label="Date and Time"
          type="datetime-local"
          value={form.dateTime}
          onChange={(value) => setForm({ ...form, dateTime: value })}
        />
        <TextInputField
          id="event-price"
          label="Ticket Price (₹)"
          type="number"
          min="0"
          step="0.01"
          value={form.price}
          onChange={(value) => setForm({ ...form, price: value })}
          placeholder="1500"
        />
        <TextInputField
          id="event-seats"
          label="Available Seats"
          type="number"
          min="0"
          step="1"
          disabled={Boolean(editingEvent)}
          value={form.availableSeats}
          onChange={(value) => setForm({ ...form, availableSeats: value })}
          placeholder="120"
        />
        {editingEvent ? (
          <TextInputField
            id="event-seat-adjustment"
            label="Seat Adjustment (+/-)"
            type="number"
            step="1"
            value={form.seatAdjustment}
            onChange={(value) => setForm({ ...form, seatAdjustment: value })}
            placeholder="Optional delta e.g. 20 or -5"
          />
        ) : null}

        <div className="sm:col-span-2 lg:col-span-3">
          <TextInputField
            id="event-description"
            label="Description (Optional)"
            type="text"
            value={form.description}
            onChange={(value) => setForm({ ...form, description: value })}
            placeholder="Schedule highlights or experience overview"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-rose-950/40 transition-all duration-200 hover:-translate-y-0.5 hover:bg-rose-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 ${
              isSubmitting ? 'animate-pulse' : ''
            }`}
          >
            {isSubmitting
              ? 'Saving...'
              : editingEvent
                ? 'Save Changes'
                : 'Create Event'}
          </button>
        </div>
      </div>
    </form>
  );
}
