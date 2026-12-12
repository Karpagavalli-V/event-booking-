import { clientEnv } from '../config/env';

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  price: number;
  availableSeats: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  price: number;
  availableSeats: number;
}

export type EventUpdatePayload = Omit<EventPayload, 'availableSeats'> & {
  seatAdjustment?: number;
};

export interface EventSearchFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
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

async function requestEventApi<TData>(
  path: string,
  options: {
    method: 'GET' | 'POST' | 'PUT' | 'DELETE';
    token?: string;
    body?: unknown;
  },
  defaultErrorMessage: string,
): Promise<TData | undefined> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${clientEnv.apiBaseUrl}${path}`, {
    method: options.method,
    headers,
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });

  const payload = await parseJsonSafely<ApiEnvelope<TData>>(response);

  if (!response.ok || !payload?.success) {
    throw new Error(payload?.message || defaultErrorMessage);
  }

  return payload.data;
}

export async function fetchUpcomingEvents(): Promise<EventItem[]> {
  const data = await requestEventApi<{ events?: EventItem[] }>(
    '/events',
    { method: 'GET' },
    'Failed to load upcoming events.',
  );
  return data?.events ?? [];
}

export async function searchEvents(filters: EventSearchFilters): Promise<EventItem[]> {
  const params = new URLSearchParams();

  for (const [key, rawValue] of Object.entries(filters)) {
    const trimmed = rawValue?.trim();
    if (trimmed) {
      params.set(key, trimmed);
    }
  }

  const queryString = params.toString();
  const path = queryString ? `/events/search?${queryString}` : '/events/search';

  const data = await requestEventApi<{ events?: EventItem[] }>(
    path,
    { method: 'GET' },
    'Failed to search events.',
  );
  return data?.events ?? [];
}

export async function createEvent(
  payload: EventPayload,
  token: string,
): Promise<EventItem> {
  const data = await requestEventApi<{ event?: EventItem }>(
    '/events',
    { method: 'POST', token, body: payload },
    'Failed to create event.',
  );
  if (!data?.event) {
    throw new Error('Failed to create event.');
  }
  return data.event;
}

export async function updateEvent(
  id: string,
  payload: EventUpdatePayload,
  token: string,
): Promise<EventItem> {
  const data = await requestEventApi<{ event?: EventItem }>(
    `/events/${id}`,
    { method: 'PUT', token, body: payload },
    'Failed to update event.',
  );
  if (!data?.event) {
    throw new Error('Failed to update event.');
  }
  return data.event;
}

export async function deleteEvent(id: string, token: string): Promise<void> {
  await requestEventApi<unknown>(
    `/events/${id}`,
    { method: 'DELETE', token },
    'Failed to delete event.',
  );
}

export async function addEventSeats(
  id: string,
  seats: number,
  token: string,
): Promise<EventItem> {
  const data = await requestEventApi<{ event?: EventItem }>(
    `/events/${id}/add-seats`,
    { method: 'POST', token, body: { seats } },
    'Failed to add seats.',
  );
  if (!data?.event) {
    throw new Error('Failed to add seats.');
  }
  return data.event;
}
