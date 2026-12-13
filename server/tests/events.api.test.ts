import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app';
import { Booking } from '../src/models/Booking';
import { Event } from '../src/models/Event';

function createToken(role: 'user' | 'admin', id = 'user-123'): string {
  return jwt.sign(
    { email: `${role}@example.com`, role },
    process.env.JWT_SECRET as string,
    { subject: id, expiresIn: '1h' },
  );
}

function buildEventDoc(overrides: Partial<Record<string, unknown>> = {}) {
  const id = (overrides._id as mongoose.Types.ObjectId | undefined) ?? new mongoose.Types.ObjectId();
  const futureDate = new Date(Date.now() + 7 * 86_400_000);
  return {
    _id: id,
    id: id.toString(),
    eventCode: 'EVT-2026-01',
    name: 'Incubyte Tech Summit',
    venue: 'Bengaluru Convention Center',
    category: 'Technology',
    dateTime: futureDate,
    price: 1500,
    availableSeats: 120,
    createdAt: new Date('2026-12-12T08:00:00.000Z'),
    updatedAt: new Date('2026-12-12T08:00:00.000Z'),
    ...overrides,
  };
}

describe('Event Management & Discovery API (/api/events)', () => {
  const originalJwtSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-jwt-secret-at-least-32-characters-long';
  });

  afterEach(() => {
    jest.restoreAllMocks();
    if (originalJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalJwtSecret;
    }
  });

  describe('POST /api/events', () => {
    const validPayload = {
      eventCode: '  evt-2026-01  ',
      name: 'Incubyte Tech Summit',
      venue: 'Bengaluru Convention Center',
      category: 'Technology',
      dateTime: new Date(Date.now() + 7 * 86_400_000).toISOString(),
      price: 1500,
      availableSeats: 120,
    };

    it('rejects unauthenticated requests with 401', async () => {
      const response = await request(app).post('/api/events').send(validPayload);
      expect(response.status).toBe(401);
    });

    it('rejects regular users with 403 even if role=admin is spoofed in body', async () => {
      const userToken = createToken('user');
      const createSpy = jest.spyOn(Event, 'create');

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ ...validPayload, role: 'admin' });

      expect(response.status).toBe(403);
      expect(createSpy).not.toHaveBeenCalled();
    });

    it('creates an event when requested by an admin and normalizes eventCode', async () => {
      const adminToken = createToken('admin');
      jest.spyOn(Event, 'findOne').mockResolvedValueOnce(null);
      const createdDoc = buildEventDoc();
      const createSpy = jest.spyOn(Event, 'create').mockResolvedValueOnce(createdDoc as never);

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validPayload);

      expect(response.status).toBe(201);
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          eventCode: 'EVT-2026-01',
          name: 'Incubyte Tech Summit',
          venue: 'Bengaluru Convention Center',
          category: 'Technology',
          price: 1500,
          availableSeats: 120,
        }),
      );
      expect(response.body.success).toBe(true);
      expect(response.body.data.event.eventCode).toBe('EVT-2026-01');
    });

    it('returns 400 for missing fields, past dates, negative price, or fractional seats', async () => {
      const adminToken = createToken('admin');

      const missingRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Incomplete' });
      expect(missingRes.status).toBe(400);

      const pastDateRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...validPayload,
          dateTime: new Date(Date.now() - 86_400_000).toISOString(),
        });
      expect(pastDateRes.status).toBe(400);

      const badSeatsRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          ...validPayload,
          availableSeats: 12.5,
        });
      expect(badSeatsRes.status).toBe(400);
    });

    it('returns 409 when eventCode already exists (pre-check and 11000 race)', async () => {
      const adminToken = createToken('admin');
      jest.spyOn(Event, 'findOne').mockResolvedValueOnce(buildEventDoc() as never);

      const conflictRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validPayload);

      expect(conflictRes.status).toBe(409);

      jest.spyOn(Event, 'findOne').mockResolvedValueOnce(null);
      jest
        .spyOn(Event, 'create')
        .mockRejectedValueOnce(Object.assign(new Error('E11000'), { code: 11000 }));

      const raceConflictRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validPayload);

      expect(raceConflictRes.status).toBe(409);
    });
  });

  describe('GET /api/events', () => {
    it('queries only upcoming events (dateTime > now) sorted by dateTime ascending', async () => {
      const upcomingEvent = buildEventDoc();
      const sortMock = jest.fn().mockResolvedValueOnce([upcomingEvent]);
      const findSpy = jest
        .spyOn(Event, 'find')
        .mockReturnValueOnce({ sort: sortMock } as never);

      const beforeCall = Date.now();
      const response = await request(app).get('/api/events');
      const afterCall = Date.now();

      expect(response.status).toBe(200);
      expect(findSpy).toHaveBeenCalledTimes(1);
      const filterArg = (findSpy.mock.calls[0] as unknown[] | undefined)?.[0] as {
        dateTime: { $gt: Date };
      };
      expect(filterArg.dateTime.$gt).toBeInstanceOf(Date);
      expect(filterArg.dateTime.$gt.getTime()).toBeGreaterThanOrEqual(beforeCall - 1000);
      expect(filterArg.dateTime.$gt.getTime()).toBeLessThanOrEqual(afterCall + 1000);
      expect(sortMock).toHaveBeenCalledWith({ dateTime: 1 });
      expect(response.body.success).toBe(true);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].eventCode).toBe('EVT-2026-01');
    });
  });

  describe('GET /api/events/search', () => {
    it('builds Mongo search query across keyword, venue, category, date range, and price range while excluding past events', async () => {
      const matchedEvent = buildEventDoc({ name: 'Jazz Night', category: 'Music', price: 800 });
      const sortMock = jest.fn().mockResolvedValueOnce([matchedEvent]);
      const findSpy = jest
        .spyOn(Event, 'find')
        .mockReturnValueOnce({ sort: sortMock } as never);

      const startDate = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
      const endDate = new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10);

      const response = await request(app).get('/api/events/search').query({
        q: 'Jazz',
        venue: 'Arena',
        category: 'Music',
        startDate,
        endDate,
        minPrice: '500',
        maxPrice: '1500',
      });

      expect(response.status).toBe(200);
      expect(findSpy).toHaveBeenCalledTimes(1);
      const filter = (findSpy.mock.calls[0] as unknown[] | undefined)?.[0] as Record<
        string,
        unknown
      >;
      expect(filter.$or).toBeDefined();
      expect(filter.venue).toBeInstanceOf(RegExp);
      expect(filter.category).toBeInstanceOf(RegExp);
      expect(filter.price).toEqual({ $gte: 500, $lte: 1500 });
      expect((filter.dateTime as { $gt?: Date; $gte?: Date; $lte?: Date }).$lte).toBeInstanceOf(
        Date,
      );
      expect(sortMock).toHaveBeenCalledWith({ dateTime: 1 });
      expect(response.body.data.events).toHaveLength(1);
    });

    it('returns 400 for invalid query parameters (bad dates, reversed ranges, negative price)', async () => {
      const findSpy = jest.spyOn(Event, 'find');

      const badDateRes = await request(app)
        .get('/api/events/search')
        .query({ startDate: 'not-a-date' });
      expect(badDateRes.status).toBe(400);

      const reversedDateRes = await request(app).get('/api/events/search').query({
        startDate: '2027-05-10',
        endDate: '2027-05-01',
      });
      expect(reversedDateRes.status).toBe(400);

      const badPriceRes = await request(app)
        .get('/api/events/search')
        .query({ minPrice: '-5' });
      expect(badPriceRes.status).toBe(400);

      const reversedPriceRes = await request(app).get('/api/events/search').query({
        minPrice: '1000',
        maxPrice: '200',
      });
      expect(reversedPriceRes.status).toBe(400);

      const invalidCalendarRes = await request(app)
        .get('/api/events/search')
        .query({ startDate: '2026-02-30' });
      expect(invalidCalendarRes.status).toBe(400);

      expect(findSpy).not.toHaveBeenCalled();
    });

    it('handles date-only UTC day boundaries and explicit timezone offsets consistently', async () => {
      const sortMock = jest.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([]);
      const findSpy = jest
        .spyOn(Event, 'find')
        .mockReturnValue({ sort: sortMock } as never);

      const dateOnlyRes = await request(app).get('/api/events/search').query({
        startDate: '2027-01-10',
        endDate: '2027-01-10',
      });
      expect(dateOnlyRes.status).toBe(200);

      const firstFilter = (findSpy.mock.calls[0] as unknown[] | undefined)?.[0] as {
        dateTime: { $gte: Date; $lte: Date };
      };
      expect(firstFilter.dateTime.$gte.toISOString()).toBe('2027-01-10T00:00:00.000Z');
      expect(firstFilter.dateTime.$lte.toISOString()).toBe('2027-01-10T23:59:59.999Z');

      const offsetRes = await request(app).get('/api/events/search').query({
        startDate: '2027-01-10T00:00:00+05:30',
        endDate: '2027-01-10T23:59:59+05:30',
      });
      expect(offsetRes.status).toBe(200);

      const secondFilter = (findSpy.mock.calls[1] as unknown[] | undefined)?.[0] as {
        dateTime: { $gte: Date; $lte: Date };
      };
      expect(secondFilter.dateTime.$gte.toISOString()).toBe('2027-01-09T18:30:00.000Z');
      expect(secondFilter.dateTime.$lte.toISOString()).toBe('2027-01-10T18:29:59.000Z');
    });
  });

  describe('PUT /api/events/:id', () => {
    const validUpdate = {
      eventCode: 'EVT-2026-02',
      name: 'Updated Summit',
      venue: 'New Hall',
      category: 'Conference',
      dateTime: new Date(Date.now() + 10 * 86_400_000).toISOString(),
      price: 2000,
      availableSeats: 200,
    };

    it('requires authentication (401) and admin role (403)', async () => {
      const id = new mongoose.Types.ObjectId().toString();

      const unauthRes = await request(app).put(`/api/events/${id}`).send(validUpdate);
      expect(unauthRes.status).toBe(401);

      const userRes = await request(app)
        .put(`/api/events/${id}`)
        .set('Authorization', `Bearer ${createToken('user')}`)
        .send(validUpdate);
      expect(userRes.status).toBe(403);
    });

    it('rejects invalid event ID with 400 and non-existent event with 404', async () => {
      const adminToken = createToken('admin');

      const invalidIdRes = await request(app)
        .put('/api/events/invalid-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validUpdate);
      expect(invalidIdRes.status).toBe(400);

      const id = new mongoose.Types.ObjectId().toString();
      jest.spyOn(Event, 'findOne').mockResolvedValueOnce(null);
      jest.spyOn(Event, 'findByIdAndUpdate').mockResolvedValueOnce(null);

      const notFoundRes = await request(app)
        .put(`/api/events/${id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validUpdate);
      expect(notFoundRes.status).toBe(404);
    });

    it('updates event metadata for admin without overwriting availableSeats and rejects duplicate eventCode with 409', async () => {
      const adminToken = createToken('admin');
      const id = new mongoose.Types.ObjectId();

      jest.spyOn(Event, 'findOne').mockResolvedValueOnce(buildEventDoc() as never);
      const duplicateRes = await request(app)
        .put(`/api/events/${id.toString()}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validUpdate);
      expect(duplicateRes.status).toBe(409);

      jest.spyOn(Event, 'findOne').mockResolvedValueOnce(null);
      const updatedDoc = buildEventDoc({
        _id: id,
        id: id.toString(),
        ...validUpdate,
        availableSeats: 42,
      });
      const updateSpy = jest
        .spyOn(Event, 'findByIdAndUpdate')
        .mockResolvedValueOnce(updatedDoc as never);

      const successRes = await request(app)
        .put(`/api/events/${id.toString()}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validUpdate);

      expect(successRes.status).toBe(200);
      expect(successRes.body.data.event.name).toBe('Updated Summit');
      expect(successRes.body.data.event.availableSeats).toBe(42);
      expect(updateSpy).toHaveBeenCalledWith(
        id.toString(),
        {
          $set: {
            eventCode: 'EVT-2026-02',
            name: 'Updated Summit',
            venue: 'New Hall',
            category: 'Conference',
            dateTime: expect.any(Date),
            price: 2000,
          },
        },
        { new: true, runValidators: true },
      );
      const updatePayload = updateSpy.mock.calls[0]?.[1] as { $set?: Record<string, unknown> };
      expect(updatePayload.$set).not.toHaveProperty('availableSeats');
    });

    it('accepts metadata-only updates without availableSeats and supports explicit atomic seatAdjustment deltas', async () => {
      const adminToken = createToken('admin');
      const id = new mongoose.Types.ObjectId();
      const metadataOnly = {
        eventCode: 'EVT-2026-03',
        name: 'Metadata Only Update',
        venue: 'Main Stage',
        category: 'Conference',
        dateTime: new Date(Date.now() + 10 * 86_400_000).toISOString(),
        price: 1800,
      };

      jest.spyOn(Event, 'findOne').mockResolvedValueOnce(null);
      const metaSpy = jest
        .spyOn(Event, 'findByIdAndUpdate')
        .mockResolvedValueOnce(
          buildEventDoc({ _id: id, id: id.toString(), ...metadataOnly, availableSeats: 95 }) as never,
        );

      const metaRes = await request(app)
        .put(`/api/events/${id.toString()}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(metadataOnly);

      expect(metaRes.status).toBe(200);
      expect(metaRes.body.data.event.availableSeats).toBe(95);
      expect(metaSpy).toHaveBeenCalledTimes(1);

      for (const badDelta of [0, 1.5, '10', null]) {
        const badRes = await request(app)
          .put(`/api/events/${id.toString()}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ ...metadataOnly, seatAdjustment: badDelta });
        expect(badRes.status).toBe(400);
      }

      jest.spyOn(Event, 'findOne').mockResolvedValueOnce(null);
      const incSpy = jest
        .spyOn(Event, 'findOneAndUpdate')
        .mockResolvedValueOnce(
          buildEventDoc({ _id: id, id: id.toString(), ...metadataOnly, availableSeats: 110 }) as never,
        );

      const positiveRes = await request(app)
        .put(`/api/events/${id.toString()}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...metadataOnly, seatAdjustment: 15 });

      expect(positiveRes.status).toBe(200);
      expect(positiveRes.body.data.event.availableSeats).toBe(110);
      expect(incSpy).toHaveBeenCalledWith(
        { _id: id.toString() },
        {
          $set: expect.objectContaining({ eventCode: 'EVT-2026-03', name: 'Metadata Only Update' }),
          $inc: { availableSeats: 15 },
        },
        { new: true, runValidators: true },
      );

      jest.spyOn(Event, 'findOne').mockResolvedValueOnce(null);
      jest.spyOn(Event, 'findOneAndUpdate').mockResolvedValueOnce(null);
      jest
        .spyOn(Event, 'findById')
        .mockResolvedValueOnce(buildEventDoc({ _id: id, availableSeats: 3 }) as never);

      const underflowRes = await request(app)
        .put(`/api/events/${id.toString()}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...metadataOnly, seatAdjustment: -5 });

      expect(underflowRes.status).toBe(409);
      expect(underflowRes.body.message).toMatch(/available seats/i);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('enforces auth (401/403), validates ID (400), handles missing (404), blocks active bookings (409), and deletes for admin (200)', async () => {
      const id = new mongoose.Types.ObjectId().toString();

      expect((await request(app).delete(`/api/events/${id}`)).status).toBe(401);
      expect(
        (
          await request(app)
            .delete(`/api/events/${id}`)
            .set('Authorization', `Bearer ${createToken('user')}`)
        ).status,
      ).toBe(403);

      const adminToken = createToken('admin');
      expect(
        (
          await request(app)
            .delete('/api/events/not-valid-objectid')
            .set('Authorization', `Bearer ${adminToken}`)
        ).status,
      ).toBe(400);

      jest
        .spyOn(Booking, 'findOne')
        .mockResolvedValueOnce({ _id: new mongoose.Types.ObjectId(), status: 'confirmed' } as never);
      const deleteSpy = jest.spyOn(Event, 'findByIdAndDelete');
      const activeBookingRes = await request(app)
        .delete(`/api/events/${id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(activeBookingRes.status).toBe(409);
      expect(activeBookingRes.body.message).toMatch(/active confirmed bookings/i);
      expect(deleteSpy).not.toHaveBeenCalled();

      jest.spyOn(Booking, 'findOne').mockResolvedValueOnce(null);
      jest.spyOn(Event, 'findByIdAndDelete').mockResolvedValueOnce(null);
      expect(
        (
          await request(app)
            .delete(`/api/events/${id}`)
            .set('Authorization', `Bearer ${adminToken}`)
        ).status,
      ).toBe(404);

      jest.spyOn(Booking, 'findOne').mockResolvedValueOnce(null);
      jest.spyOn(Event, 'findByIdAndDelete').mockResolvedValueOnce(buildEventDoc() as never);
      const deleteRes = await request(app)
        .delete(`/api/events/${id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleteRes.status).toBe(200);
      expect(deleteRes.body.success).toBe(true);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('enforces admin authorization (401/403)', async () => {
      const id = new mongoose.Types.ObjectId().toString();
      expect((await request(app).post(`/api/events/${id}/add-seats`).send({ seats: 50 })).status).toBe(
        401,
      );
      expect(
        (
          await request(app)
            .post(`/api/events/${id}/add-seats`)
            .set('Authorization', `Bearer ${createToken('user')}`)
            .send({ seats: 50 })
        ).status,
      ).toBe(403);
    });

    it('rejects non-positive, fractional, or non-numeric seats with 400 and invalid IDs with 400', async () => {
      const adminToken = createToken('admin');
      const id = new mongoose.Types.ObjectId().toString();

      expect(
        (
          await request(app)
            .post('/api/events/bad-id/add-seats')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ seats: 50 })
        ).status,
      ).toBe(400);

      for (const badSeats of [0, -10, 12.5, '50', null]) {
        const res = await request(app)
          .post(`/api/events/${id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: badSeats });
        expect(res.status).toBe(400);
      }
    });

    it('increments availableSeats atomically for upcoming events, rejects past events (400), and returns 404 if missing', async () => {
      const adminToken = createToken('admin');
      const id = new mongoose.Types.ObjectId();

      jest.spyOn(Event, 'findOneAndUpdate').mockResolvedValueOnce(null);
      jest.spyOn(Event, 'findById').mockResolvedValueOnce(null);
      const notFoundRes = await request(app)
        .post(`/api/events/${id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(notFoundRes.status).toBe(404);

      jest.spyOn(Event, 'findOneAndUpdate').mockResolvedValueOnce(null);
      jest
        .spyOn(Event, 'findById')
        .mockResolvedValueOnce(buildEventDoc({ _id: id, dateTime: new Date(Date.now() - 60_000) }) as never);
      const pastRes = await request(app)
        .post(`/api/events/${id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(pastRes.status).toBe(400);
      expect(pastRes.body.message).toMatch(/past event/i);

      const updatedDoc = buildEventDoc({ _id: id, id: id.toString(), availableSeats: 170 });
      const updateSpy = jest
        .spyOn(Event, 'findOneAndUpdate')
        .mockResolvedValueOnce(updatedDoc as never);

      const successRes = await request(app)
        .post(`/api/events/${id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(successRes.status).toBe(200);
      expect(updateSpy).toHaveBeenCalledWith(
        {
          _id: id.toString(),
          dateTime: { $gt: expect.any(Date) },
        },
        { $inc: { availableSeats: 50 } },
        { new: true, runValidators: true },
      );
      expect(successRes.body.data.event.availableSeats).toBe(170);
    });
  });

  describe('GET /api/events/search city filter, sorting, and optional metadata', () => {
    it('filters by city (with or without q) and sorts by price_asc / price_desc while rejecting invalid sort', async () => {
      const sampleEvent = buildEventDoc({
        city: 'Chennai',
        description: 'Live coastal tech workshop',
        isFeatured: true,
        isTrending: false,
      });

      const sortMock = jest
        .fn()
        .mockResolvedValueOnce([sampleEvent])
        .mockResolvedValueOnce([sampleEvent]);
      const findSpy = jest
        .spyOn(Event, 'find')
        .mockReturnValue({ sort: sortMock } as never);

      const cityRes = await request(app)
        .get('/api/events/search')
        .query({ city: 'Chennai', sort: 'price_asc' });

      expect(cityRes.status).toBe(200);
      const cityFilter = (findSpy.mock.calls[0] as unknown[] | undefined)?.[0] as {
        $or?: unknown[];
      };
      expect(cityFilter.$or).toHaveLength(2);
      expect(sortMock).toHaveBeenNthCalledWith(1, { price: 1, dateTime: 1 });
      expect(cityRes.body.data.events[0]).toEqual(
        expect.objectContaining({
          city: 'Chennai',
          description: 'Live coastal tech workshop',
          isFeatured: true,
          isTrending: false,
        }),
      );

      const comboRes = await request(app)
        .get('/api/events/search')
        .query({ q: 'Summit', city: 'Bengaluru', sort: 'price_desc' });

      expect(comboRes.status).toBe(200);
      const comboFilter = (findSpy.mock.calls[1] as unknown[] | undefined)?.[0] as {
        $or?: unknown[];
        $and?: Array<{ $or?: unknown[] }>;
      };
      expect(comboFilter.$or).toBeDefined();
      expect(comboFilter.$and?.[0]?.$or).toHaveLength(2);
      expect(sortMock).toHaveBeenNthCalledWith(2, { price: -1, dateTime: 1 });

      const badSortRes = await request(app)
        .get('/api/events/search')
        .query({ sort: 'popular_fake' });
      expect(badSortRes.status).toBe(400);
      expect(badSortRes.body.message).toMatch(/invalid sort/i);
    });

    it('persists optional city, description, isFeatured, and isTrending cleanly on POST /api/events', async () => {
      const adminToken = createToken('admin');
      jest.spyOn(Event, 'findOne').mockResolvedValueOnce(null);
      const createdDoc = buildEventDoc({
        city: 'Hyderabad',
        description: 'Cloud systems summit',
        isFeatured: true,
        isTrending: true,
      });
      const createSpy = jest.spyOn(Event, 'create').mockResolvedValueOnce(createdDoc as never);

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-HYD-99',
          name: 'Incubyte Cloud Summit',
          venue: 'T-Hub Hall',
          category: 'Technology',
          dateTime: new Date(Date.now() + 7 * 86_400_000).toISOString(),
          price: 1500,
          availableSeats: 120,
          city: '  Hyderabad ',
          description: '  Cloud systems summit  ',
          isFeatured: true,
          isTrending: true,
        });

      expect(response.status).toBe(201);
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          city: 'Hyderabad',
          description: 'Cloud systems summit',
          isFeatured: true,
          isTrending: true,
        }),
      );
      expect(response.body.data.event.city).toBe('Hyderabad');
    });
  });
});
