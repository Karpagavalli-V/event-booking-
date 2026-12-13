import { render, screen, waitFor, within } from '@testing-library/react';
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

describe('EventDiscovery', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows loading state and renders featured + upcoming event cards with real API data', async () => {
    let resolveEvents: (events: eventApi.EventItem[]) => void = () => {};
    vi.spyOn(eventApi, 'fetchUpcomingEvents').mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveEvents = resolve;
        }),
    );

    render(<EventDiscovery session={null} />);

    expect(
      screen.getByRole('heading', { name: /discover experiences worth remembering/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/loading upcoming events/i)).toBeInTheDocument();

    resolveEvents(mockEvents);

    await waitFor(() => {
      expect(screen.getByText('Craftsmanship Summit')).toBeInTheDocument();
    });

    expect(screen.getByText('EVT-TECH-01')).toBeInTheDocument();
    expect(screen.getByText(/Bengaluru Hall/i)).toBeInTheDocument();
    expect(screen.getAllByText('Technology').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/1,500|1500/)).toBeInTheDocument();
    expect(screen.getByText(/120 seats/i)).toBeInTheDocument();
    expect(screen.getByText('Winter Jazz Night')).toBeInTheDocument();
  });

  it('shows polished empty state with Clear All Filters and displays error alerts on API failures', async () => {
    vi.spyOn(eventApi, 'fetchUpcomingEvents')
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(new Error('Failed to load events.'));

    const { unmount } = render(<EventDiscovery session={null} />);

    await waitFor(() => {
      expect(screen.getByText(/no upcoming events match/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /clear all filters/i })).toBeInTheDocument();

    unmount();

    render(<EventDiscovery session={null} />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Failed to load events.');
    });
  });

  it('searches by keyword, category, date range, price range, and hero search with reset', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(eventApi, 'fetchUpcomingEvents')
      .mockResolvedValue(mockEvents);
    const searchSpy = vi
      .spyOn(eventApi, 'searchEvents')
      .mockResolvedValueOnce([mockEvents[1]!])
      .mockResolvedValueOnce([mockEvents[0]!]);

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

    await user.type(screen.getByLabelText(/quick search upcoming events/i), 'Summit');
    await user.click(screen.getByRole('button', { name: /search shows/i }));

    await waitFor(() => {
      expect(searchSpy).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'Summit' }));
    });
  });

  it('never renders admin event management controls inside discovery for regular or admin sessions', async () => {
    vi.spyOn(eventApi, 'fetchUpcomingEvents').mockResolvedValue(mockEvents);

    const { rerender } = render(<EventDiscovery session={userSession} />);

    await waitFor(() => {
      expect(screen.getByText('Craftsmanship Summit')).toBeInTheDocument();
    });

    expect(screen.queryByRole('heading', { name: /create event/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^edit$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^delete$/i })).not.toBeInTheDocument();

    rerender(<EventDiscovery session={adminSession} />);
    expect(screen.queryByRole('heading', { name: /create event/i })).not.toBeInTheDocument();
  });

  it('opens Event Details modal, lets authenticated users select ticket quantity & confirm booking, and disables sold-out/excess actions', async () => {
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

    expect(screen.getByRole('button', { name: /^sold out$/i })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /book tickets/i }));

    const dialog = screen.getByRole('dialog', { name: 'Craftsmanship Summit' });
    const qtyInput = within(dialog).getByLabelText(/tickets to book for craftsmanship summit/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');

    expect(within(dialog).getByText(/ticket price × 2/i)).toBeInTheDocument();
    expect(within(dialog).getAllByText(/3,000|3000/).length).toBeGreaterThanOrEqual(1);

    await user.click(within(dialog).getByRole('button', { name: /confirm & book tickets/i }));

    await waitFor(() => {
      expect(bookSpy).toHaveBeenCalledWith('evt-1', 2, 'user-jwt-token');
    });

    expect(within(dialog).getByRole('status')).toHaveTextContent(/confirmed 2 ticket/i);
    expect(within(dialog).getByText(/118 seats available/i)).toBeInTheDocument();
    expect(onBookingSuccess).toHaveBeenCalledTimes(1);

    await user.clear(qtyInput);
    await user.type(qtyInput, '500');
    expect(
      within(dialog).getByRole('button', { name: /confirm & book tickets/i }),
    ).toBeDisabled();
  });

  it('redirects logged-out users to Sign In when clicking Sign In to Book Tickets in details modal', async () => {
    const user = userEvent.setup();
    const onRequestSignIn = vi.fn();
    vi.spyOn(eventApi, 'fetchUpcomingEvents').mockResolvedValueOnce([mockEvents[0]!]);

    render(<EventDiscovery session={null} onRequestSignIn={onRequestSignIn} />);

    await waitFor(() => {
      expect(screen.getByText('Craftsmanship Summit')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /view details/i }));
    const dialog = screen.getByRole('dialog', { name: 'Craftsmanship Summit' });
    await user.click(within(dialog).getByRole('button', { name: /sign in to book tickets/i }));

    expect(onRequestSignIn).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog', { name: 'Craftsmanship Summit' })).not.toBeInTheDocument();
  });

  it('shows modal error alert without altering seats on booking failure and disables past events clearly', async () => {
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

    expect(screen.getByRole('button', { name: /event started — booking closed/i })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /book tickets/i }));
    const dialog = screen.getByRole('dialog', { name: 'Craftsmanship Summit' });
    await user.click(within(dialog).getByRole('button', { name: /confirm & book tickets/i }));

    await waitFor(() => {
      expect(within(dialog).getByRole('alert')).toHaveTextContent('Not enough available seats.');
    });
    expect(within(dialog).getByText(/120 seats available/i)).toBeInTheDocument();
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

  it('pre-filters initial upcoming events when launched with an initialCategory from Landing Page', async () => {
    const searchSpy = vi
      .spyOn(eventApi, 'searchEvents')
      .mockResolvedValueOnce([mockEvents[0]!]);

    render(<EventDiscovery session={null} initialCategory="Technology" />);

    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith({ category: 'Technology' });
    });
    expect(screen.getByLabelText(/category filter/i)).toHaveValue('Technology');
    expect(screen.getByText('Craftsmanship Summit')).toBeInTheDocument();
  });

  it('supports Featured/Trending showcases, city & category exploration cards, sorting, Load More pagination, and event descriptions', async () => {
    const user = userEvent.setup();
    const richCatalog: eventApi.EventItem[] = Array.from({ length: 8 }, (_, index) => ({
      id: `rich-${index + 1}`,
      eventCode: `SP-RICH-0${index + 1}`,
      name: `Marketplace Show ${index + 1}`,
      venue: `Auditorium ${index + 1}`,
      city: index === 0 ? 'Chennai' : 'Bengaluru',
      category: index === 0 ? 'Sports' : 'Technology',
      description: `Detailed live schedule for Marketplace Show ${index + 1}.`,
      dateTime: `2026-12-${String(20 + index).padStart(2, '0')}T10:00:00.000Z`,
      price: 500 + index * 200,
      availableSeats: 40 + index,
      isFeatured: index === 0,
      isTrending: index === 1,
      createdAt: '2026-12-12T08:00:00.000Z',
      updatedAt: '2026-12-12T08:00:00.000Z',
    }));

    const fetchSpy = vi.spyOn(eventApi, 'fetchUpcomingEvents').mockResolvedValue(richCatalog);
    const searchSpy = vi
      .spyOn(eventApi, 'searchEvents')
      .mockResolvedValueOnce([richCatalog[0]!])
      .mockResolvedValueOnce([richCatalog[0]!])
      .mockResolvedValueOnce([richCatalog[7]!]);

    render(<EventDiscovery session={null} />);

    await waitFor(() => {
      expect(screen.getByText('8 matching events')).toBeInTheDocument();
    });

    expect(screen.getByText('Curated Demo Picks')).toBeInTheDocument();
    expect(screen.getByText('Showing 6 of 8 events')).toBeInTheDocument();
    expect(screen.queryByText('Marketplace Show 7')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /load more events/i }));
    expect(screen.getByText('Showing 8 of 8 events')).toBeInTheDocument();
    expect(screen.getByText('Marketplace Show 7')).toBeInTheDocument();

    const featuredRegion = screen.getByRole('region', { name: /featured spotlight/i });
    await user.click(within(featuredRegion).getByRole('button', { name: /view details/i }));
    const dialog = screen.getByRole('dialog', { name: 'Marketplace Show 1' });
    expect(
      within(dialog).getByText('Detailed live schedule for Marketplace Show 1.'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Auditorium 1, Chennai')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: /close marketplace show 1/i }));

    const citySection = screen.getByRole('region', { name: /explore by city/i });
    await user.click(within(citySection).getByRole('button', { name: /^chennai$/i }));
    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith({ city: 'Chennai' });
    });

    const catSection = screen.getByRole('region', { name: /explore by category/i });
    await user.click(within(catSection).getByRole('button', { name: /sports/i }));
    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith({ city: 'Chennai', category: 'Sports' });
    });

    await user.selectOptions(screen.getByLabelText(/sort by/i), 'price_desc');
    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledWith({
        city: 'Chennai',
        category: 'Sports',
        sort: 'price_desc',
      });
    });

    const upcomingSection = screen.getByRole('region', { name: /upcoming events/i });
    await user.click(within(upcomingSection).getByRole('button', { name: /clear all filters/i }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });
  });
});
