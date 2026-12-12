import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  bookEventTickets,
  cancelBooking,
  fetchMyBookings,
  type BookingItem,
} from './bookingApi';

const sampleBooking: BookingItem = {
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
    dateTime: '2026-12-25T10:00:00.000Z',
    price: 1500,
    availableSeats: 118,
  },
};

describe('bookingApi', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('bookEventTickets sends POST /api/events/:id/book with Bearer token and handles errors', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: { booking: sampleBooking, availableSeats: 118 },
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: false, message: 'Not enough available seats.' }),
          { status: 409, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await bookEventTickets('evt-1', 2, 'user-jwt');

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:5000/api/events/evt-1/book', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer user-jwt',
      },
      body: JSON.stringify({ tickets: 2 }),
    });
    expect(result).toEqual({ booking: sampleBooking, availableSeats: 118 });

    await expect(bookEventTickets('evt-1', 200, 'user-jwt')).rejects.toThrow(
      'Not enough available seats.',
    );
  });

  it('fetchMyBookings requests GET /api/bookings/me with Bearer token', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({ success: true, data: { bookings: [sampleBooking] } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const bookings = await fetchMyBookings('user-jwt');

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:5000/api/bookings/me', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer user-jwt',
      },
    });
    expect(bookings).toEqual([sampleBooking]);
  });

  it('cancelBooking posts to /api/bookings/:id/cancel and surfaces server error messages', async () => {
    const cancelled = { ...sampleBooking, status: 'cancelled' as const };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: { booking: cancelled, availableSeats: 120 },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: false, message: 'Booking is already cancelled.' }),
          { status: 409, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await cancelBooking('bkg-1', 'user-jwt');
    expect(result.booking.status).toBe('cancelled');
    expect(result.availableSeats).toBe(120);

    await expect(cancelBooking('bkg-1', 'user-jwt')).rejects.toThrow(
      'Booking is already cancelled.',
    );
  });

  it('includes Idempotency-Key header when provided to bookEventTickets', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          data: { booking: sampleBooking, availableSeats: 118 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    await bookEventTickets('evt-1', 2, 'user-jwt', 'idem-uuid-001');

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:5000/api/events/evt-1/book', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer user-jwt',
        'Idempotency-Key': 'idem-uuid-001',
      },
      body: JSON.stringify({ tickets: 2 }),
    });
  });
});
