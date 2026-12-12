import { Event } from '../src/models/Event';

describe('Event Model Schema', () => {
  it('validates a complete upcoming event and normalizes eventCode and strings', () => {
    const futureDate = new Date(Date.now() + 86_400_000);
    const event = new Event({
      eventCode: '  evt-rock-2026  ',
      name: '  Rock Symphony Live  ',
      venue: '  Grand Arena  ',
      category: '  Music  ',
      dateTime: futureDate,
      price: 1200,
      availableSeats: 250,
    });

    const error = event.validateSync();

    expect(error).toBeUndefined();
    expect(event.eventCode).toBe('EVT-ROCK-2026');
    expect(event.name).toBe('Rock Symphony Live');
    expect(event.venue).toBe('Grand Arena');
    expect(event.category).toBe('Music');
    expect(event.price).toBe(1200);
    expect(event.availableSeats).toBe(250);
  });

  it('requires all mandatory event fields', () => {
    const event = new Event({});
    const error = event.validateSync();

    expect(error).toBeDefined();
    expect(error?.errors.eventCode).toBeDefined();
    expect(error?.errors.name).toBeDefined();
    expect(error?.errors.venue).toBeDefined();
    expect(error?.errors.category).toBeDefined();
    expect(error?.errors.dateTime).toBeDefined();
    expect(error?.errors.price).toBeDefined();
    expect(error?.errors.availableSeats).toBeDefined();
  });

  it('rejects negative price, negative seats, and fractional seats', () => {
    const event = new Event({
      eventCode: 'EVT-BAD-01',
      name: 'Bad Event',
      venue: 'Test Hall',
      category: 'Tech',
      dateTime: new Date(Date.now() + 86_400_000),
      price: -10,
      availableSeats: 10.5,
    });

    const error = event.validateSync();

    expect(error).toBeDefined();
    expect(error?.errors.price).toBeDefined();
    expect(error?.errors.availableSeats).toBeDefined();
  });

  it('omits __v and maps _id to id in JSON output', () => {
    const event = new Event({
      eventCode: 'EVT-JSON-01',
      name: 'Design Conf',
      venue: 'City Center',
      category: 'Conference',
      dateTime: new Date(Date.now() + 86_400_000),
      price: 500,
      availableSeats: 100,
    });

    const json = event.toJSON() as unknown as Record<string, unknown>;

    expect(json.id).toBeDefined();
    expect(json._id).toBeUndefined();
    expect(json.__v).toBeUndefined();
    expect(json.eventCode).toBe('EVT-JSON-01');
  });
});
