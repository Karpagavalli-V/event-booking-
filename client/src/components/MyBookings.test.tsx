import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as bookingApi from '../services/bookingApi';
import { MyBookings } from './MyBookings';

const futureDate = new Date(Date.now() + 7 * 86_400_000).toISOString();
const pastDate = new Date(Date.now() - 86_400_000).toISOString();

const mockBookings: bookingApi.BookingItem[] = [
  {
    id: 'bkg-1',
    userId: 'user-1',
    eventId: 'evt-1',
    tickets: 2,
    pricePerTicket: 1500,
    totalPrice: 3000,
    status: 'confirmed',
    bookedAt: '2026-12-12T09:00:00.000Z',
    event: {
      id: 'evt-1',
      eventCode: 'EVT-TECH-01',
      name: 'Craftsmanship Summit',
      venue: 'Bengaluru Hall',
      category: 'Technology',
      dateTime: futureDate,
      price: 1500,
      availableSeats: 118,
    },
  },
  {
    id: 'bkg-2',
    userId: 'user-1',
    eventId: 'evt-2',
    tickets: 1,
    pricePerTicket: 900,
    totalPrice: 900,
    status: 'cancelled',
    bookedAt: '2026-12-11T09:00:00.000Z',
    event: {
      id: 'evt-2',
      eventCode: 'EVT-MUS-02',
      name: 'Winter Jazz Night',
      venue: 'Mumbai Hall',
      category: 'Music',
      dateTime: futureDate,
      price: 900,
      availableSeats: 60,
    },
  },
  {
    id: 'bkg-3',
    userId: 'user-1',
    eventId: 'evt-3',
    tickets: 3,
    pricePerTicket: 500,
    totalPrice: 1500,
    status: 'confirmed',
    bookedAt: '2026-12-01T09:00:00.000Z',
    event: {
      id: 'evt-3',
      eventCode: 'EVT-PAST-03',
      name: 'Past Meetup',
      venue: 'Delhi Hub',
      category: 'Community',
      dateTime: pastDate,
      price: 500,
      availableSeats: 10,
    },
  },
];

describe('MyBookings', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows loading state and then renders empty state when user has no bookings', async () => {
    let resolveBookings: (items: bookingApi.BookingItem[]) => void = () => {};
    vi.spyOn(bookingApi, 'fetchMyBookings').mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveBookings = resolve;
        }),
    );

    render(<MyBookings token="user-jwt" />);

    expect(screen.getByText(/loading your bookings/i)).toBeInTheDocument();

    resolveBookings([]);

    await waitFor(() => {
      expect(screen.getByText(/you have not booked any tickets yet/i)).toBeInTheDocument();
    });
  });

  it('displays error alert if loading bookings fails', async () => {
    vi.spyOn(bookingApi, 'fetchMyBookings').mockRejectedValueOnce(
      new Error('Failed to load bookings.'),
    );

    render(<MyBookings token="user-jwt" />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Failed to load bookings.');
    });
  });

  it('renders booking details, requires cancellation confirmation, disables invalid cancels, and filters status tabs', async () => {
    const user = userEvent.setup();
    const onBookingCancelled = vi.fn();
    vi.spyOn(bookingApi, 'fetchMyBookings').mockResolvedValueOnce(mockBookings);
    const cancelSpy = vi.spyOn(bookingApi, 'cancelBooking').mockResolvedValueOnce({
      booking: { ...mockBookings[0]!, status: 'cancelled' },
      availableSeats: 120,
    });

    render(<MyBookings token="user-jwt" onBookingCancelled={onBookingCancelled} />);

    await waitFor(() => {
      expect(screen.getByText('Craftsmanship Summit')).toBeInTheDocument();
    });

    expect(screen.getByText('EVT-TECH-01')).toBeInTheDocument();
    expect(screen.getByText(/3,000|3000/)).toBeInTheDocument();

    // Confirmed booking displays genuine View Digital Pass modal with verified QR code
    await user.click(screen.getAllByRole('button', { name: /view digital pass/i })[0]!);
    const passDialog = screen.getByRole('dialog', { name: /digital ticket pass/i });
    expect(within(passDialog).getByText('bkg-1')).toBeInTheDocument();
    expect(
      within(passDialog).getByRole('img', { name: /verified qr pass for booking bkg-1/i }),
    ).toBeInTheDocument();
    await user.click(within(passDialog).getByRole('button', { name: /close digital ticket pass/i }));

    const activeCancelBtn = screen.getByRole('button', { name: /^cancel booking$/i });
    const cancelledBtn = screen.getByRole('button', { name: /already cancelled/i });
    const pastEventBtn = screen.getByRole('button', { name: /event started/i });

    expect(activeCancelBtn).toBeEnabled();
    expect(cancelledBtn).toBeDisabled();
    expect(pastEventBtn).toBeDisabled();

    await user.click(activeCancelBtn);
    const confirmDialog = screen.getByRole('dialog', { name: /cancel booking/i });
    await user.click(within(confirmDialog).getByRole('button', { name: /keep booking/i }));
    expect(cancelSpy).not.toHaveBeenCalled();

    await user.click(activeCancelBtn);
    const confirmDialog2 = screen.getByRole('dialog', { name: /cancel booking/i });
    await user.click(within(confirmDialog2).getByRole('button', { name: /confirm cancellation/i }));

    await waitFor(() => {
      expect(cancelSpy).toHaveBeenCalledWith('bkg-1', 'user-jwt');
    });

    expect(screen.getByRole('status')).toHaveTextContent(/cancelled/i);
    expect(onBookingCancelled).toHaveBeenCalledWith('evt-1', 120);
    expect(screen.getAllByRole('button', { name: /already cancelled/i })).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: /^confirmed \(1\)$/i }));
    expect(screen.getByText('Past Meetup')).toBeInTheDocument();
    expect(screen.queryByText('Winter Jazz Night')).not.toBeInTheDocument();
  });

  it('shows error alert if cancellation request fails', async () => {
    const user = userEvent.setup();
    vi.spyOn(bookingApi, 'fetchMyBookings').mockResolvedValueOnce([mockBookings[0]!]);
    vi.spyOn(bookingApi, 'cancelBooking').mockRejectedValueOnce(
      new Error('Cannot cancel a booking after the event has started.'),
    );

    render(<MyBookings token="user-jwt" />);

    await waitFor(() => {
      expect(screen.getByText('Craftsmanship Summit')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^cancel booking$/i }));
    const confirmDialog = screen.getByRole('dialog', { name: /cancel booking/i });
    await user.click(within(confirmDialog).getByRole('button', { name: /confirm cancellation/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Cannot cancel a booking after the event has started.',
      );
    });
  });
});
