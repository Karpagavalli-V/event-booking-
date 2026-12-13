import { requestApi } from './apiClient';

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  city?: string;
  category: string;
  description?: string;
  dateTime: string;
  price: number;
  availableSeats: number;
  isFeatured?: boolean;
  isTrending?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EventPayload {
  eventCode: string;
  name: string;
  venue: string;
  city?: string;
  category: string;
  description?: string;
  dateTime: string;
  price: number;
  availableSeats: number;
  isFeatured?: boolean;
  isTrending?: boolean;
}

export type EventUpdatePayload = Omit<EventPayload, 'availableSeats'> & {
  seatAdjustment?: number;
};

export type EventSortValue = 'date_asc' | 'price_asc' | 'price_desc';

export interface EventSearchFilters {
  q?: string;
  name?: string;
  venue?: string;
  city?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: EventSortValue | '';
}

export async function fetchUpcomingEvents(): Promise<EventItem[]> {
  const data = await requestApi<{ events?: EventItem[] }>(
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

  const data = await requestApi<{ events?: EventItem[] }>(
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
  const data = await requestApi<{ event?: EventItem }>(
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
  const data = await requestApi<{ event?: EventItem }>(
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
  await requestApi<unknown>(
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
  const data = await requestApi<{ event?: EventItem }>(
    `/events/${id}/add-seats`,
    { method: 'POST', token, body: { seats } },
    'Failed to add seats.',
  );
  if (!data?.event) {
    throw new Error('Failed to add seats.');
  }
  return data.event;
}
