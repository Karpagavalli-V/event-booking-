import { requestApi } from './apiClient';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingEventSummary {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  price: number;
  availableSeats: number;
}

export interface BookingItem {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  pricePerTicket: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt?: string;
  event: BookingEventSummary | null;
}

export interface BookTicketsResult {
  booking: BookingItem;
  availableSeats: number;
}

export interface CancelBookingResult {
  booking: BookingItem;
  availableSeats: number;
}

export async function bookEventTickets(
  eventId: string,
  tickets: number,
  token: string,
  idempotencyKey?: string,
): Promise<BookTicketsResult> {
  const data = await requestApi<BookTicketsResult>(
    `/events/${eventId}/book`,
    {
      method: 'POST',
      token,
      body: { tickets },
      ...(idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : {}),
    },
    'Failed to book tickets.',
  );

  if (!data) {
    throw new Error('Failed to book tickets.');
  }
  return data;
}

export async function fetchMyBookings(token: string): Promise<BookingItem[]> {
  const data = await requestApi<{ bookings?: BookingItem[] }>(
    '/bookings/me',
    { method: 'GET', token },
    'Failed to load bookings.',
  );
  return data?.bookings ?? [];
}

export async function cancelBooking(
  bookingId: string,
  token: string,
): Promise<CancelBookingResult> {
  const data = await requestApi<CancelBookingResult>(
    `/bookings/${bookingId}/cancel`,
    { method: 'POST', token },
    'Failed to cancel booking.',
  );

  if (!data) {
    throw new Error('Failed to cancel booking.');
  }
  return data;
}
