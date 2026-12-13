import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LoginResult } from '../services/authApi';
import * as eventApi from '../services/eventApi';
import { AdminDashboard } from './AdminDashboard';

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
];

describe('AdminDashboard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('blocks non-admin users and renders access restriction notice', () => {
    const fetchSpy = vi.spyOn(eventApi, 'fetchUpcomingEvents');
    const { rerender } = render(<AdminDashboard session={null} />);

    expect(screen.getByText(/administrator access required/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /new event/i })).not.toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();

    rerender(<AdminDashboard session={userSession} />);
    expect(screen.getByText(/administrator access required/i)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('renders summary KPIs and allows admin to create, edit, add seats, and delete with confirmation modal', async () => {
    const user = userEvent.setup();
    vi.spyOn(eventApi, 'fetchUpcomingEvents').mockResolvedValueOnce(sampleEvents);

    const createdEvent: eventApi.EventItem = {
      ...sampleEvents[0]!,
      id: 'evt-2',
      eventCode: 'EVT-NEW-02',
      name: 'Cloud Workshop',
      price: 800,
      availableSeats: 50,
    };

    const createSpy = vi.spyOn(eventApi, 'createEvent').mockResolvedValueOnce(createdEvent);
    const updateSpy = vi
      .spyOn(eventApi, 'updateEvent')
      .mockResolvedValueOnce({ ...sampleEvents[0]!, name: 'Updated Summit' });
    const addSeatsSpy = vi
      .spyOn(eventApi, 'addEventSeats')
      .mockResolvedValueOnce({ ...sampleEvents[0]!, name: 'Updated Summit', availableSeats: 170 });
    const deleteSpy = vi.spyOn(eventApi, 'deleteEvent').mockResolvedValueOnce(undefined);

    render(<AdminDashboard session={adminSession} />);

    await waitFor(() => {
      expect(screen.getByText('Craftsmanship Summit')).toBeInTheDocument();
    });
    expect(screen.getByText(/upcoming shows/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /new event/i }));
    await user.type(screen.getByLabelText(/event code/i), 'EVT-NEW-02');
    await user.type(screen.getByLabelText(/^event name/i), 'Cloud Workshop');
    await user.type(screen.getByLabelText(/^venue/i), 'Hyderabad Hub');
    await user.type(screen.getByLabelText(/^category$/i), 'Workshop');
    await user.type(screen.getByLabelText(/date and time/i), '2027-01-15T14:00');
    await user.type(screen.getByLabelText(/ticket price/i), '800');
    await user.type(screen.getByLabelText(/available seats/i), '50');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByText('Cloud Workshop')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: /^edit$/i })[0]!);
    const nameInput = screen.getByLabelText(/^event name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Updated Summit');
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
    await user.type(seatInputs[0]!, '0');
    await user.click(screen.getAllByRole('button', { name: /add seats/i })[0]!);
    expect(screen.getByRole('alert')).toHaveTextContent(/positive whole number/i);
    expect(addSeatsSpy).not.toHaveBeenCalled();

    await user.clear(seatInputs[0]!);
    await user.type(seatInputs[0]!, '50');
    await user.click(screen.getAllByRole('button', { name: /add seats/i })[0]!);

    await waitFor(() => {
      expect(addSeatsSpy).toHaveBeenCalledWith('evt-1', 50, 'admin-jwt-token');
    });
    expect(screen.getByText(/170 seats/i)).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: /^delete$/i })[0]!);
    expect(screen.getByRole('dialog', { name: /delete event/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^cancel$/i }));
    expect(deleteSpy).not.toHaveBeenCalled();

    await user.click(screen.getAllByRole('button', { name: /^delete$/i })[0]!);
    await user.click(screen.getByRole('button', { name: /confirm delete/i }));

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('evt-1', 'admin-jwt-token');
    });
    expect(screen.queryByText('Updated Summit')).not.toBeInTheDocument();
  });
});
