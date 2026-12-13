import { Event } from '../src/models/Event';
import { DEMO_EVENTS_CATALOG, seedDemoEvents } from '../src/services/demoSeedService';

describe('Demo Event Seed Service', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('defines at least 18 unique upcoming synthetic events across all required categories and Indian cities', () => {
    expect(DEMO_EVENTS_CATALOG.length).toBeGreaterThanOrEqual(18);

    const codes = new Set(DEMO_EVENTS_CATALOG.map((item) => item.eventCode));
    expect(codes.size).toBe(DEMO_EVENTS_CATALOG.length);

    const categories = new Set(DEMO_EVENTS_CATALOG.map((item) => item.category));
    for (const requiredCategory of [
      'Technology',
      'Music',
      'Conferences',
      'Workshops',
      'Entertainment',
      'Sports',
      'Startups',
      'Business',
      'Education',
    ]) {
      expect(categories.has(requiredCategory)).toBe(true);
    }

    const cities = new Set(DEMO_EVENTS_CATALOG.map((item) => item.city));
    for (const requiredCity of [
      'Chennai',
      'Bengaluru',
      'Coimbatore',
      'Hyderabad',
      'Mumbai',
      'Delhi',
    ]) {
      expect(cities.has(requiredCity)).toBe(true);
    }
  });

  it('inserts only missing demo events safely and skips existing eventCodes without modifying bookings or existing seats', async () => {
    const existingSubset = [
      { eventCode: DEMO_EVENTS_CATALOG[0]!.eventCode },
      { eventCode: DEMO_EVENTS_CATALOG[1]!.eventCode },
    ];
    const leanMock = jest.fn().mockResolvedValueOnce(existingSubset);
    const selectMock = jest.fn().mockReturnValueOnce({ lean: leanMock });
    jest.spyOn(Event, 'find').mockReturnValueOnce({ select: selectMock } as never);

    const insertSpy = jest.spyOn(Event, 'insertMany').mockImplementationOnce(async (docs: unknown) => {
      const list = docs as Array<{ eventCode: string }>;
      return list.map((d) => ({ eventCode: d.eventCode })) as never;
    });

    const now = new Date('2026-12-13T10:00:00.000Z');
    const result = await seedDemoEvents(now);

    expect(result.totalDefined).toBe(DEMO_EVENTS_CATALOG.length);
    expect(result.skippedCount).toBe(2);
    expect(result.insertedCount).toBe(DEMO_EVENTS_CATALOG.length - 2);
    expect(result.skippedCodes).toEqual([
      DEMO_EVENTS_CATALOG[0]!.eventCode,
      DEMO_EVENTS_CATALOG[1]!.eventCode,
    ]);
    expect(insertSpy).toHaveBeenCalledTimes(1);

    const insertedDocs = insertSpy.mock.calls[0]?.[0] as Array<{
      eventCode: string;
      dateTime: Date;
      availableSeats: number;
    }>;
    for (const doc of insertedDocs) {
      expect(doc.dateTime.getTime()).toBeGreaterThan(now.getTime());
      expect(Number.isInteger(doc.availableSeats)).toBe(true);
      expect(doc.availableSeats).toBeGreaterThan(0);
    }
  });

  it('skips insertMany entirely when all demo eventCodes already exist (idempotent re-run)', async () => {
    const allExisting = DEMO_EVENTS_CATALOG.map((item) => ({ eventCode: item.eventCode }));
    const leanMock = jest.fn().mockResolvedValueOnce(allExisting);
    const selectMock = jest.fn().mockReturnValueOnce({ lean: leanMock });
    jest.spyOn(Event, 'find').mockReturnValueOnce({ select: selectMock } as never);

    const insertSpy = jest.spyOn(Event, 'insertMany');

    const result = await seedDemoEvents();

    expect(result.insertedCount).toBe(0);
    expect(result.skippedCount).toBe(DEMO_EVENTS_CATALOG.length);
    expect(insertSpy).not.toHaveBeenCalled();
  });
});
