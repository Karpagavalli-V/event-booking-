import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LoginResult } from '../services/authApi';
import * as bookingApi from '../services/bookingApi';
import * as eventApi from '../services/eventApi';
import { EventDiscovery } from './EventDiscovery';

const mockEvents: eventApi.EventItem[] = [
  {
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
  },
  {
    id: 'evt-2',
    eventCode: 'EVT-MUS-02',
    name: 'Winter Jazz Night',
    venue: 'Mumbai Amphitheatre',
    category: 'Music',
    dateTime: '2026-12-28T19:30:00.000Z',
    price: 900,
    availableSeats: 60,
    createdAt: '2026-12-12T08:00:00.000Z',
    updatedAt: '2026-12-12T08:00:00.000Z',
  },
];

const adminSession: LoginResult = {
  token: 'admin-jwt-token',
  user: {
    id: 'admin-1',
    name: 'Admin User',
    email: 'admin@example.com',
    role: 'admin',
    createdAt: '2026-12-12T06:00:00.000Z',
  },
};

const userSession: LoginResult = {
  token: 'user-jwt-token',
  user: {
    id: 'user-1',
    name: 'Regular User',
    email: 'user@example.com',
    role: 'user',
    createdAt: '2026-12-12T06:00:00.000Z',
  },
};

describe('EventDiscovery', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows loading state and renders upcoming event cards with all details', async () => {
    let resolveEvents: (events: eventApi.EventItem[]) => void = () => {};
    vi.spyOn(eventApi, 'fetchUpcomingEvents').mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveEvents = resolve;
        }),
    );

    render(<EventDiscovery session={null} />);

    expect(screen.getByText(/loading upcoming events/i)).toBeInTheDocument();

    resolveEvents(mockEvents);

    await waitFor(() => {
      expect(screen.getByText('Craftsmanship Summit')).toBeInTheDocument();
    });

    expect(screen.getByText('EVT-TECH-01')).toBeInTheDocument();
    expect(screen.getByText(/Bengaluru Hall/i)).toBeInTheDocument();
    expect(screen.getByText('Technology')).toBeInTheDocument();
    expect(screen.getByText(/1,500|1500/)).toBeInTheDocument();
    expect(screen.getByText(/120 seats/i)).toBeInTheDocument();
    expect(screen.getByText('Winter Jazz Night')).toBeInTheDocument();
  });

  it('shows empty state when no events exist and error alert when loading fails', async () => {
    vi.spyOn(eventApi, 'fetchUpcomingEvents')
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(new Error('Failed to load events.'));

    const { unmount } = render(<EventDiscovery session={null} />);

    await waitFor(() => {
      expect(screen.getByText(/no upcoming events match/i)).toBeInTheDocument();
    });

    unmount();

    render(<EventDiscovery session={null} />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Failed to load events.');
    });
  });

  it('searches by keyword, category, date range, and price range and supports reset', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(eventApi, 'fetchUpcomingEvents')
      .mockResolvedValue(mockEvents);
    const searchSpy = vi
      .spyOn(eventApi, 'searchEvents')
      .mockResolvedValueOnce([mockEvents[1]!]);

    render(<EventDiscovery session={null} />);

    await waitFor(() => {
      expect(screen.getByText('Craftsmanship Summit')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/search events/i), 'Jazz');
    await user.type(screen.getByLabelText(/category filter/i), 'Music');
    await user.type(screen.getByLabelText(/start date/i), '2026-12-20');
    await user.type(screen.getByLabelText(/end date/i), '2026-12-30');
    await user.type(screen.getByLabelText(/min price/i), '500');
    await user.type(screen.getByLabelText(/max price/i), '1200');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith({
        q: 'Jazz',
        category: 'Music',
        startDate: '2026-12-20',
        endDate: '2026-12-30',
        minPrice: '500',
        maxPrice: '1200',
      });
    });

    expect(screen.queryByText('Craftsmanship Summit')).not.toBeInTheDocument();
    expect(screen.getByText('Winter Jazz Night')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /reset filters/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });
  });

  it('hides admin management controls from regular users', async () => {
    vi.spyOn(eventApi, 'fetchUpcomingEvents').mockResolvedValueOnce(mockEvents);

    render(<EventDiscovery session={userSession} />);

    await waitFor(() => {
      expect(screen.getByText('Craftsmanship Summit')).toBeInTheDocument();
    });

    expect(screen.queryByRole('heading', { name: /create event/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add seats/i })).not.toBeInTheDocument();
  });

  it('allows admin to create, edit, add seats, and delete events', async () => {
    const user = userEvent.setup();
    vi.spyOn(eventApi, 'fetchUpcomingEvents').mockResolvedValueOnce([mockEvents[0]!]);

    const newEvent: eventApi.EventItem = {
      ...mockEvents[1]!,
      id: 'evt-3',
      eventCode: 'EVT-NEW-03',
      name: 'Cloud Workshop',
    };
    const createSpy = vi.spyOn(eventApi, 'createEvent').mockResolvedValueOnce(newEvent);
    const updateSpy = vi
      .spyOn(eventApi, 'updateEvent')
      .mockResolvedValueOnce({ ...mockEvents[0]!, name: 'Updated Summit' });
    const addSeatsSpy = vi
      .spyOn(eventApi, 'addEventSeats')
      .mockResolvedValueOnce({ ...mockEvents[0]!, name: 'Updated Summit', availableSeats: 170 });
    const deleteSpy = vi.spyOn(eventApi, 'deleteEvent').mockResolvedValueOnce(undefined);

    render(<EventDiscovery session={adminSession} />);

    await waitFor(() => {
      expect(screen.getByText('Craftsmanship Summit')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/event code/i), 'EVT-NEW-03');
    await user.type(screen.getByLabelText(/^event name/i), 'Cloud Workshop');
    await user.type(screen.getByLabelText(/^venue/i), 'Hyderabad Hub');
    await user.type(screen.getByLabelText(/^category$/i), 'Workshop');
    await user.type(screen.getByLabelText(/date and time/i), '2027-01-15T14:00');
    await user.type(screen.getByLabelText(/ticket price/i), '750');
    await user.type(screen.getByLabelText(/available seats/i), '80');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          eventCode: 'EVT-NEW-03',
          name: 'Cloud Workshop',
          venue: 'Hyderabad Hub',
          category: 'Workshop',
          price: 750,
          availableSeats: 80,
        }),
        'admin-jwt-token',
      );
    });

    expect(screen.getByText('Cloud Workshop')).toBeInTheDocument();

    const editButtons = screen.getAllByRole('button', { name: /^edit$/i });
    await user.click(editButtons[0]!);

    const editNameInput = screen.getByLabelText(/^event name/i);
    await user.clear(editNameInput);
    await user.type(editNameInput, 'Updated Summit');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        'evt-1',
        expect.objectContaining({ name: 'Updated Summit' }),
        'admin-jwt-token',
      );
    });
    expect(updateSpy.mock.calls[0]?.[1]).not.toHaveProperty('availableSeats');

    expect(screen.getByText('Updated Summit')).toBeInTheDocument();

    const seatInputs = screen.getAllByLabelText(/seats to add/i);
    await user.type(seatInputs[0]!, '50');
    const addSeatsButtons = screen.getAllByRole('button', { name: /add seats/i });
    await user.click(addSeatsButtons[0]!);

    await waitFor(() => {
      expect(addSeatsSpy).toHaveBeenCalledWith('evt-1', 50, 'admin-jwt-token');
    });

    expect(screen.getByText(/170 seats/i)).toBeInTheDocument();

    await user.type(seatInputs[0]!, '0');
    await user.click(addSeatsButtons[0]!);
    expect(screen.getByRole('alert')).toHaveTextContent(/positive whole number/i);
    expect(addSeatsSpy).toHaveBeenCalledTimes(1);

    const deleteButtons = screen.getAllByRole('button', { name: /^delete$/i });
    await user.click(deleteButtons[0]!);
    await user.click(screen.getByRole('button', { name: /^cancel$/i }));
    expect(deleteSpy).not.toHaveBeenCalled();

    await user.click(screen.getAllByRole('button', { name: /^delete$/i })[0]!);
    await user.click(screen.getByRole('button', { name: /confirm delete/i }));

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('evt-1', 'admin-jwt-token');
    });

    expect(screen.queryByText('Updated Summit')).not.toBeInTheDocument();
  });

  it('allows authenticated users to select tickets, view total price, book tickets, and disables invalid booking actions', async () => {
    const user = userEvent.setup();
    const soldOutEvent: eventApi.EventItem = {
      ...mockEvents[1]!,
      availableSeats: 0,
    };
    const onBookingSuccess = vi.fn();

    vi.spyOn(eventApi, 'fetchUpcomingEvents').mockResolvedValueOnce([
      mockEvents[0]!,
      soldOutEvent,
    ]);
    const bookSpy = vi.spyOn(bookingApi, 'bookEventTickets').mockResolvedValueOnce({
      booking: {
        id: 'bkg-99',
        userId: 'user-1',
        eventId: 'evt-1',
        tickets: 2,
        pricePerTicket: 1500,
        totalPrice: 3000,
        status: 'confirmed',
        bookedAt: '2026-12-12T09:00:00.000Z',
        event: null,
      },
      availableSeats: 118,
    });

    render(<EventDiscovery session={userSession} onBookingSuccess={onBookingSuccess} />);

    await waitFor(() => {
      expect(screen.getByText('Craftsmanship Summit')).toBeInTheDocument();
    });

    const bookButtons = screen.getAllByRole('button', { name: /book tickets/i });
    expect(bookButtons[1]).toBeDisabled();

    const qtyInput = screen.getByLabelText(/tickets to book for craftsmanship summit/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');

    expect(screen.getByText(/3,000|3000/)).toBeInTheDocument();

    await user.click(bookButtons[0]!);

    await waitFor(() => {
      expect(bookSpy).toHaveBeenCalledWith('evt-1', 2, 'user-jwt-token');
    });

    expect(screen.getByText(/118 seats/i)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/booked 2 ticket/i);
    expect(onBookingSuccess).toHaveBeenCalledTimes(1);

    await user.clear(qtyInput);
    await user.type(qtyInput, '500');
    expect(screen.getAllByRole('button', { name: /book tickets/i })[0]).toBeDisabled();
  });

  it('shows card alert without altering seats on booking failure and disables past events clearly', async () => {
    const user = userEvent.setup();
    const pastEvent: eventApi.EventItem = {
      ...mockEvents[1]!,
      id: 'evt-past',
      name: 'Expired Conference',
      dateTime: new Date(Date.now() - 3_600_000).toISOString(),
    };

    vi.spyOn(eventApi, 'fetchUpcomingEvents').mockResolvedValueOnce([
      mockEvents[0]!,
      pastEvent,
    ]);
    vi.spyOn(bookingApi, 'bookEventTickets').mockRejectedValueOnce(
      new Error('Not enough available seats.'),
    );

    render(<EventDiscovery session={userSession} />);

    await waitFor(() => {
      expect(screen.getByText('Craftsmanship Summit')).toBeInTheDocument();
    });

    const pastButton = screen.getByRole('button', { name: /event started/i });
    expect(pastButton).toBeDisabled();
    expect(
      screen.getByLabelText(/tickets to book for expired conference/i),
    ).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /^book tickets$/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Not enough available seats.');
    });
    expect(screen.getByText(/120 seats/i)).toBeInTheDocument();
  });

  it('validates inverted filter date and price ranges client-side before calling searchEvents', async () => {
    const user = userEvent.setup();
    vi.spyOn(eventApi, 'fetchUpcomingEvents').mockResolvedValueOnce(mockEvents);
    const searchSpy = vi.spyOn(eventApi, 'searchEvents');

    render(<EventDiscovery session={null} />);

    await waitFor(() => {
      expect(screen.getByText('Craftsmanship Summit')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/start date/i), '2026-12-30');
    await user.type(screen.getByLabelText(/end date/i), '2026-12-20');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/start date cannot be after end date/i);
    expect(searchSpy).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText(/start date/i));
    await user.clear(screen.getByLabelText(/end date/i));
    await user.type(screen.getByLabelText(/min price/i), '2000');
    await user.type(screen.getByLabelText(/max price/i), '500');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/min price cannot exceed max price/i);
    expect(searchSpy).not.toHaveBeenCalled();
  });
});
