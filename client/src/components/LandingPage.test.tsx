import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LoginResult } from '../services/authApi';
import * as bookingApi from '../services/bookingApi';
import * as eventApi from '../services/eventApi';
import { LandingPage } from './LandingPage';

const sampleEvents: eventApi.EventItem[] = [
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
    availableSeats: 45,
    createdAt: '2026-12-12T08:00:00.000Z',
    updatedAt: '2026-12-12T08:00:00.000Z',
  },
];

const userSession: LoginResult = {
  token: 'user-jwt-token',
  user: {
    id: 'user-1',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    role: 'user',
    createdAt: '2026-12-12T06:00:00.000Z',
  },
};

function createProps(overrides: Partial<Parameters<typeof LandingPage>[0]> = {}) {
  return {
    session: null,
    onExploreEvents: vi.fn(),
    onSelectCategory: vi.fn(),
    onOpenBookings: vi.fn(),
    onOpenAuth: vi.fn(),
    onSessionExpired: vi.fn(),
    onNotify: vi.fn(),
    ...overrides,
  };
}

describe('LandingPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders hero, five category showcases, value propositions, three workflow steps, and logged-out CTAs', async () => {
    vi.spyOn(eventApi, 'fetchUpcomingEvents').mockResolvedValueOnce([]);
    const user = userEvent.setup();
    const props = createProps();

    render(<LandingPage {...props} />);

    const heroSection = screen.getByRole('region', { name: /stagepass hero/i });
    expect(
      within(heroSection).getByRole('heading', { name: /every moment deserves a stage/i }),
    ).toBeInTheDocument();
    expect(within(heroSection).getByRole('button', { name: /^explore events$/i })).toBeInTheDocument();
    expect(within(heroSection).getByRole('button', { name: /how it works/i })).toBeInTheDocument();

    const categorySection = screen.getByRole('region', { name: /find your kind of room/i });
    expect(within(categorySection).getByRole('heading', { name: 'Music & Concerts' })).toBeInTheDocument();
    expect(within(categorySection).getByRole('heading', { name: 'Technology' })).toBeInTheDocument();
    expect(within(categorySection).getByRole('heading', { name: 'Conferences' })).toBeInTheDocument();
    expect(within(categorySection).getByRole('heading', { name: 'Workshops' })).toBeInTheDocument();
    expect(within(categorySection).getByRole('heading', { name: 'Entertainment' })).toBeInTheDocument();

    const whySection = screen.getByRole('region', { name: /built around trust/i });
    expect(within(whySection).getByText(/real-time seat availability/i)).toBeInTheDocument();
    expect(within(whySection).getByText(/secure booking/i)).toBeInTheDocument();
    expect(within(whySection).getByText(/transparent pricing/i)).toBeInTheDocument();
    expect(within(whySection).getByText(/easy booking management/i)).toBeInTheDocument();
    expect(within(whySection).getByText(/flexible pre-event cancellation/i)).toBeInTheDocument();

    const howSection = screen.getByRole('region', { name: /from discovery to curtain call/i });
    expect(within(howSection).getByText('01 — Discover')).toBeInTheDocument();
    expect(within(howSection).getByText('02 — Select')).toBeInTheDocument();
    expect(within(howSection).getByText('03 — Confirm')).toBeInTheDocument();
    expect(
      within(howSection).getByText(/explore upcoming events and find experiences you love/i),
    ).toBeInTheDocument();
    expect(within(howSection).getByText(/choose the event and ticket quantity/i)).toBeInTheDocument();
    expect(
      within(howSection).getByText(/complete your reservation with real-time seat availability/i),
    ).toBeInTheDocument();

    const closingSection = screen.getByRole('region', {
      name: /your next great experience starts here/i,
    });
    expect(
      within(closingSection).getByText(/find your next event and make every moment count/i),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/upcoming shows are being scheduled/i)).toBeInTheDocument();
    });

    await user.click(within(heroSection).getByRole('button', { name: /^explore events$/i }));
    await user.click(within(closingSection).getByRole('button', { name: /^explore events$/i }));
    expect(props.onExploreEvents).toHaveBeenCalledTimes(2);

    await user.click(within(categorySection).getByRole('button', { name: /technology/i }));
    expect(props.onSelectCategory).toHaveBeenCalledWith('Technology');

    await user.click(within(closingSection).getByRole('button', { name: /create free account/i }));
    expect(props.onOpenAuth).toHaveBeenCalledWith('register');
  });

  it('loads real upcoming events, supports loading/error recovery, and lets logged-out visitors request Sign In from details modal', async () => {
    let resolvePending: (events: eventApi.EventItem[]) => void = () => {};
    const fetchSpy = vi
      .spyOn(eventApi, 'fetchUpcomingEvents')
      .mockRejectedValueOnce(new Error('Upstream timeout'))
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolvePending = resolve;
          }),
      );

    const user = userEvent.setup();
    const props = createProps({ session: null });

    render(<LandingPage {...props} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Upstream timeout');
    await user.click(screen.getByRole('button', { name: /retry/i }));

    expect(screen.getByText(/loading featured upcoming events/i)).toBeInTheDocument();
    resolvePending(sampleEvents);

    await waitFor(() => {
      expect(screen.getByText('Craftsmanship Summit')).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByText('EVT-TECH-01')).toBeInTheDocument();
    expect(screen.getByText('Winter Jazz Night')).toBeInTheDocument();
    expect(screen.getByText('Bengaluru Hall')).toBeInTheDocument();
    expect(screen.getByText(/1,500|1500/)).toBeInTheDocument();
    expect(screen.getByText(/120 seats left/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /view all events/i }));
    expect(props.onExploreEvents).toHaveBeenCalledTimes(1);

    const viewBookButtons = screen.getAllByRole('button', { name: /view & book/i });
    await user.click(viewBookButtons[0]!);

    const dialog = screen.getByRole('dialog', { name: 'Craftsmanship Summit' });
    await user.click(within(dialog).getByRole('button', { name: /sign in to book tickets/i }));
    expect(props.onOpenAuth).toHaveBeenCalledWith('login');
  });

  it('renders logged-in actions and supports direct booking from Featured Events', async () => {
    vi.spyOn(eventApi, 'fetchUpcomingEvents').mockResolvedValueOnce([sampleEvents[0]!]);
    const bookSpy = vi.spyOn(bookingApi, 'bookEventTickets').mockResolvedValueOnce({
      booking: {
        id: 'bkg-1',
        userId: 'user-1',
        eventId: 'evt-1',
        tickets: 1,
        pricePerTicket: 1500,
        totalPrice: 1500,
        status: 'confirmed',
        bookedAt: '2026-12-12T09:00:00.000Z',
        event: null,
      },
      availableSeats: 119,
    });

    const user = userEvent.setup();
    const props = createProps({ session: userSession });

    render(<LandingPage {...props} />);

    await waitFor(() => {
      expect(screen.getByText('Craftsmanship Summit')).toBeInTheDocument();
    });

    expect(screen.queryByRole('button', { name: /create free account/i })).not.toBeInTheDocument();
    const bookingsCta = screen.getByRole('button', { name: /go to my bookings/i });
    await user.click(bookingsCta);
    expect(props.onOpenBookings).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /view & book/i }));
    const dialog = screen.getByRole('dialog', { name: 'Craftsmanship Summit' });
    await user.click(within(dialog).getByRole('button', { name: /confirm & book tickets/i }));

    await waitFor(() => {
      expect(bookSpy).toHaveBeenCalledWith('evt-1', 1, 'user-jwt-token');
    });
    expect(props.onNotify).toHaveBeenCalledWith(
      'success',
      'Booked 1 ticket for "Craftsmanship Summit".',
    );
  });
});
