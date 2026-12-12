import { clientEnv } from '../config/env';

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

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

async function parseJsonSafely<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

async function requestBookingApi<TData>(
  path: string,
  options: {
    method: 'GET' | 'POST';
    token: string;
    body?: unknown;
  },
  defaultErrorMessage: string,
): Promise<TData> {
  const response = await fetch(`${clientEnv.apiBaseUrl}${path}`, {
    method: options.method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${options.token}`,
    },
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });

  const payload = await parseJsonSafely<ApiEnvelope<TData>>(response);

  if (!response.ok || !payload?.success || !payload.data) {
    throw new Error(payload?.message || defaultErrorMessage);
  }

  return payload.data;
}

export async function bookEventTickets(
  eventId: string,
  tickets: number,
  token: string,
): Promise<BookTicketsResult> {
  return requestBookingApi<BookTicketsResult>(
    `/events/${eventId}/book`,
    { method: 'POST', token, body: { tickets } },
    'Failed to book tickets.',
  );
}

export async function fetchMyBookings(token: string): Promise<BookingItem[]> {
  const data = await requestBookingApi<{ bookings?: BookingItem[] }>(
    '/bookings/me',
    { method: 'GET', token },
    'Failed to load bookings.',
  );
  return data.bookings ?? [];
}

export async function cancelBooking(
  bookingId: string,
  token: string,
): Promise<CancelBookingResult> {
  return requestBookingApi<CancelBookingResult>(
    `/bookings/${bookingId}/cancel`,
    { method: 'POST', token },
    'Failed to cancel booking.',
  );
}
