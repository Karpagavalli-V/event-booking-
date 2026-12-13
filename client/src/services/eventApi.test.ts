import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  fetchUpcomingEvents,
  searchEvents,
  updateEvent,
  type EventItem,
} from './eventApi';

const sampleEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'EVT-2026-01',
  name: 'Incubyte Tech Summit',
  venue: 'Bengaluru Hall',
  category: 'Technology',
  dateTime: '2026-12-25T10:00:00.000Z',
  price: 1500,
  availableSeats: 120,
  createdAt: '2026-12-12T08:00:00.000Z',
  updatedAt: '2026-12-12T08:00:00.000Z',
};

describe('eventApi', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('fetchUpcomingEvents requests GET /api/events and returns event list', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({ success: true, data: { events: [sampleEvent] } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const events = await fetchUpcomingEvents();

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:5000/api/events', {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    expect(events).toEqual([sampleEvent]);
  });

  it('searchEvents serializes active search and filter parameters cleanly', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({ success: true, data: { events: [sampleEvent] } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const events = await searchEvents({
      q: 'Summit',
      category: 'Technology',
      city: 'Bengaluru',
      sort: 'price_asc',
      startDate: '2026-12-20',
      endDate: '2026-12-30',
      minPrice: '500',
      maxPrice: '2000',
      venue: '',
    });

    const calledUrl = fetchMock.mock.calls[0]?.[0] as string;
    expect(calledUrl).toContain('http://localhost:5000/api/events/search?');
    expect(calledUrl).toContain('q=Summit');
    expect(calledUrl).toContain('category=Technology');
    expect(calledUrl).toContain('city=Bengaluru');
    expect(calledUrl).toContain('sort=price_asc');
    expect(calledUrl).toContain('startDate=2026-12-20');
    expect(calledUrl).toContain('endDate=2026-12-30');
    expect(calledUrl).toContain('minPrice=500');
    expect(calledUrl).toContain('maxPrice=2000');
    expect(calledUrl).not.toContain('venue=');
    expect(events).toEqual([sampleEvent]);
  });

  it('createEvent posts event payload with Bearer token and surfaces server errors', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, data: { event: sampleEvent } }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: false, message: 'Event code already exists.' }),
          { status: 409, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    const payload = {
      eventCode: 'EVT-2026-01',
      name: 'Incubyte Tech Summit',
      venue: 'Bengaluru Hall',
      category: 'Technology',
      dateTime: '2026-12-25T10:00:00.000Z',
      price: 1500,
      availableSeats: 120,
    };

    const created = await createEvent(payload, 'admin-token');
    expect(created).toEqual(sampleEvent);
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:5000/api/events', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer admin-token',
      },
      body: JSON.stringify(payload),
    });

    await expect(createEvent(payload, 'admin-token')).rejects.toThrow(
      'Event code already exists.',
    );
  });

  it('updateEvent, deleteEvent, and addEventSeats send authenticated requests', async () => {
    const updatedEvent = { ...sampleEvent, availableSeats: 170 };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, data: { event: updatedEvent } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, message: 'Event deleted successfully' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, data: { event: updatedEvent } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    const payload = {
      eventCode: 'EVT-2026-01',
      name: 'Incubyte Tech Summit',
      venue: 'Bengaluru Hall',
      category: 'Technology',
      dateTime: '2026-12-25T10:00:00.000Z',
      price: 1500,
      availableSeats: 170,
    };

    const updated = await updateEvent('evt-1', payload, 'admin-token');
    expect(updated.availableSeats).toBe(170);

    await deleteEvent('evt-1', 'admin-token');

    const withSeats = await addEventSeats('evt-1', 50, 'admin-token');
    expect(withSeats.availableSeats).toBe(170);
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://localhost:5000/api/events/evt-1/add-seats',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer admin-token',
        },
        body: JSON.stringify({ seats: 50 }),
      },
    );
  });
});
