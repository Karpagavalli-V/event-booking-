import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { EventItem } from '../services/eventApi';
import { EventForm } from './EventForm';

const sampleEditableEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'EVT-TECH-01',
  name: 'Craftsmanship Summit',
  venue: 'Bengaluru Hall',
  category: 'Technology',
  dateTime: '2026-12-25T10:00:00.000Z',
  price: 1500,
  availableSeats: 120,
  createdAt: '2026-12-12T08:00:00.000Z',
  updatedAt: '2026-12-12T08:00:00.000Z',
};

describe('EventForm', () => {
  it('validates text fields, future date, non-negative price, and whole seat counts before submitting', async () => {
    const user = userEvent.setup();
    const onSubmitEvent = vi.fn().mockResolvedValue(undefined);
    render(<EventForm editingEvent={null} onSubmitEvent={onSubmitEvent} onCancelEdit={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /create event/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/at least 2 characters/i);
    expect(onSubmitEvent).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/event code/i), 'EVT-01');
    await user.type(screen.getByLabelText(/^event name/i), 'Valid Summit');
    await user.type(screen.getByLabelText(/^venue/i), 'Bengaluru');
    await user.type(screen.getByLabelText(/^category$/i), 'Tech');
    await user.type(screen.getByLabelText(/date and time/i), '2020-01-01T10:00');
    await user.click(screen.getByRole('button', { name: /create event/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/future event date/i);

    await user.clear(screen.getByLabelText(/date and time/i));
    await user.type(screen.getByLabelText(/date and time/i), '2027-02-15T10:00');
    await user.type(screen.getByLabelText(/ticket price/i), '-50');
    await user.click(screen.getByRole('button', { name: /create event/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/non-negative number/i);

    await user.clear(screen.getByLabelText(/ticket price/i));
    await user.type(screen.getByLabelText(/ticket price/i), '500');
    await user.type(screen.getByLabelText(/available seats/i), '12.5');
    await user.click(screen.getByRole('button', { name: /create event/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/non-negative whole number/i);
    expect(onSubmitEvent).not.toHaveBeenCalled();
  });

  it('displays server 409 duplicate event code error without wiping typed fields', async () => {
    const user = userEvent.setup();
    const onSubmitEvent = vi
      .fn()
      .mockRejectedValueOnce(new Error('Event code already exists.'));
    render(<EventForm editingEvent={null} onSubmitEvent={onSubmitEvent} onCancelEdit={vi.fn()} />);

    await user.type(screen.getByLabelText(/event code/i), 'EVT-DUP-01');
    await user.type(screen.getByLabelText(/^event name/i), 'Duplicate Code Event');
    await user.type(screen.getByLabelText(/^venue/i), 'Main Hall');
    await user.type(screen.getByLabelText(/^category$/i), 'Tech');
    await user.type(screen.getByLabelText(/date and time/i), '2027-02-15T10:00');
    await user.type(screen.getByLabelText(/ticket price/i), '500');
    await user.type(screen.getByLabelText(/available seats/i), '50');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Event code already exists.');
    });
    expect(screen.getByLabelText(/event code/i)).toHaveValue('EVT-DUP-01');
  });

  it('protects availableSeats in edit mode and supports optional validated seatAdjustment', async () => {
    const user = userEvent.setup();
    const onSubmitEvent = vi.fn().mockResolvedValue(undefined);
    render(
      <EventForm
        editingEvent={sampleEditableEvent}
        onSubmitEvent={onSubmitEvent}
        onCancelEdit={vi.fn()}
      />,
    );

    const seatsInput = screen.getByLabelText(/available seats/i);
    expect(seatsInput).toBeDisabled();

    const adjustmentInput = screen.getByLabelText(/seat adjustment/i);
    await user.type(adjustmentInput, '0');
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/non-zero whole number/i);
    expect(onSubmitEvent).not.toHaveBeenCalled();

    await user.clear(adjustmentInput);
    await user.type(adjustmentInput, '15');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(onSubmitEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          eventCode: 'EVT-TECH-01',
          seatAdjustment: 15,
        }),
        'evt-1',
      );
    });
    const submittedPayload = onSubmitEvent.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(submittedPayload).not.toHaveProperty('availableSeats');
  });
});
