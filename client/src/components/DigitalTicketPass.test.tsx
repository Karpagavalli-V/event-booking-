import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { EventItem } from '../services/eventApi';
import { DigitalTicketPass } from './DigitalTicketPass';
import { EventDetailModal } from './EventDetailModal';

const sampleEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'EVT-PASS-01',
  name: 'StagePass Symphony Live',
  venue: 'Music Academy',
  city: 'Chennai',
  category: 'Music',
  description: 'An evening orchestral performance on StagePass.',
  dateTime: '2026-12-29T19:00:00.000Z',
  price: 1200,
  availableSeats: 40,
  createdAt: '2026-12-12T08:00:00.000Z',
  updatedAt: '2026-12-12T08:00:00.000Z',
};

describe('DigitalTicketPass and EventDetailModal Pass Reveal', () => {
  it('renders DigitalTicketPass with booking details and verified QR SVG only for valid booking IDs', () => {
    const { rerender } = render(
      <DigitalTicketPass
        ticket={{
          bookingId: '676a9b2c1d2e3f4a5b6c7d8e',
          eventName: 'StagePass Symphony Live',
          eventCode: 'EVT-PASS-01',
          venue: 'Music Academy',
          city: 'Chennai',
          dateTime: '2026-12-29T19:00:00.000Z',
          tickets: 2,
          totalPrice: 2400,
          status: 'confirmed',
        }}
      />,
    );

    expect(screen.getByText('676a9b2c1d2e3f4a5b6c7d8e')).toBeInTheDocument();
    const qrSvg = screen.getByRole('img', {
      name: /verified qr pass for booking 676a9b2c1d2e3f4a5b6c7d8e/i,
    });
    expect(qrSvg).toBeInTheDocument();
    // Version 3 (29x29) + 4-module quiet zone on each side => 37x37 viewBox
    expect(qrSvg).toHaveAttribute('viewBox', '0 0 37 37');

    // Missing/unverified ID must never display a fabricated QR or random ID
    rerender(
      <DigitalTicketPass
        ticket={{
          eventName: 'StagePass Symphony Live',
          eventCode: 'EVT-PASS-01',
          venue: 'Music Academy',
          dateTime: '2026-12-29T19:00:00.000Z',
          tickets: 1,
          totalPrice: 1200,
        }}
      />,
    );

    expect(screen.getByText(/verified in my bookings history/i)).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /verified qr pass/i })).not.toBeInTheDocument();
  });

  it('reveals digital pass with QR after booking returns genuine result and switches Overview / Schedule tabs', async () => {
    const user = userEvent.setup();
    const onBook = vi.fn().mockResolvedValueOnce({
      booking: {
        id: 'bkg-pass-77',
        userId: 'user-1',
        eventId: 'evt-1',
        tickets: 2,
        pricePerTicket: 1200,
        totalPrice: 2400,
        status: 'confirmed',
        bookedAt: '2026-12-13T10:00:00.000Z',
        event: null,
      },
      availableSeats: 38,
    });

    render(
      <EventDetailModal
        event={sampleEvent}
        isAuthenticated={true}
        isPastEvent={false}
        onClose={vi.fn()}
        onBook={onBook}
        onRequestSignIn={vi.fn()}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'StagePass Symphony Live' });
    expect(
      within(dialog).getByText('An evening orchestral performance on StagePass.'),
    ).toBeInTheDocument();

    await user.click(within(dialog).getByRole('tab', { name: /schedule & policy/i }));
    expect(within(dialog).getByText(/^scheduled event start$/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/eligible for full seat restoration/i)).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /increase ticket quantity/i }));
    await user.click(within(dialog).getByRole('button', { name: /confirm & book tickets/i }));

    await waitFor(() => {
      expect(onBook).toHaveBeenCalledWith('evt-1', 2);
    });

    const passRegion = within(dialog).getByRole('region', {
      name: /digital ticket pass for stagepass symphony live/i,
    });
    expect(within(passRegion).getByText('bkg-pass-77')).toBeInTheDocument();
    expect(
      within(passRegion).getByRole('img', { name: /verified qr pass for booking bkg-pass-77/i }),
    ).toBeInTheDocument();

    // Confirmed ticket pass spans full modal width cleanly instead of crowding the narrow form sidebar
    expect(passRegion.parentElement).toHaveClass('md:col-span-12');
    expect(dialog.querySelector('.max-w-2xl')).not.toBeNull();
    expect(dialog.querySelector('.overflow-x-hidden')).not.toBeNull();
  });

  it('separates booking details and QR stub into non-overlapping compartments with safe long-reference wrapping', () => {
    const longBookingId = '676a9b2c1d2e3f4a5b6c7d8e_stagepass_passref_987654';
    render(
      <DigitalTicketPass
        ticket={{
          bookingId: longBookingId,
          eventName: 'Symphony Orchestra & Electronic Fusion Festival Night',
          eventCode: 'EVT-SYMPH-2026',
          venue: 'Jawaharlal Nehru Indoor Stadium Complex',
          city: 'Chennai',
          dateTime: '2026-12-29T19:00:00.000Z',
          tickets: 4,
          totalPrice: 12499,
          status: 'confirmed',
        }}
      />,
    );

    const pass = screen.getByTestId('digital-ticket-pass');
    const details = screen.getByTestId('digital-ticket-details');
    const qrStub = screen.getByTestId('digital-ticket-qr-stub');

    expect(details).toHaveClass('min-w-0');
    expect(details.parentElement).toHaveClass('grid-cols-1', 'sm:grid-cols-[minmax(0,1fr)_184px]');
    expect(details.contains(qrStub)).toBe(false);
    expect(qrStub.contains(details)).toBe(false);
    expect(pass.contains(details)).toBe(true);
    expect(pass.contains(qrStub)).toBe(true);

    const refNode = screen.getByText(longBookingId);
    expect(refNode).toHaveClass('break-all');
    expect(within(details).getByText('4')).toHaveClass('tabular-nums');
    expect(within(details).getByText(/12,499|12499/)).toHaveClass('tabular-nums');
    expect(
      within(qrStub).getByRole('img', { name: new RegExp(longBookingId) }),
    ).toBeInTheDocument();
  });

  it('supports Escape key closing and accessible close control on modal pass view', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <EventDetailModal
        event={sampleEvent}
        isAuthenticated={true}
        isPastEvent={false}
        onClose={onClose}
        onBook={vi.fn()}
        onRequestSignIn={vi.fn()}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'StagePass Symphony Live' });
    expect(
      within(dialog).getByRole('button', { name: /close stagepass symphony live/i }),
    ).toBeEnabled();

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
