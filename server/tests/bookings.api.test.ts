import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app';
import { Booking } from '../src/models/Booking';
import { Event } from '../src/models/Event';

function createToken(role: 'user' | 'admin', id: string): string {
  return jwt.sign(
    { email: `${id}@example.com`, role },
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
    venue: 'Bengaluru Hall',
    category: 'Technology',
    dateTime: futureDate,
    price: 1500,
    availableSeats: 10,
    createdAt: new Date('2026-12-12T08:00:00.000Z'),
    updatedAt: new Date('2026-12-12T08:00:00.000Z'),
    ...overrides,
  };
}

describe('Ticket Booking & Cancellation APIs', () => {
  const originalJwtSecret = process.env.JWT_SECRET;
  const userId = new mongoose.Types.ObjectId().toString();
  const otherUserId = new mongoose.Types.ObjectId().toString();
  let mockSession: {
    withTransaction: jest.Mock;
    endSession: jest.Mock;
  };

  function setupMockSession(overrides: { withTransaction?: jest.Mock } = {}) {
    mockSession = {
      withTransaction:
        overrides.withTransaction ??
        jest.fn(async (operation: () => Promise<unknown>) => operation()),
      endSession: jest.fn(async () => undefined),
    };
    jest.spyOn(mongoose, 'startSession').mockResolvedValue(mockSession as never);
    return mockSession;
  }

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-jwt-secret-at-least-32-characters-long';
    setupMockSession();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    if (originalJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalJwtSecret;
    }
  });

  describe('POST /api/events/:id/book', () => {
    it('requires authentication (401)', async () => {
      const eventId = new mongoose.Types.ObjectId().toString();
      const response = await request(app)
        .post(`/api/events/${eventId}/book`)
        .send({ tickets: 2 });

      expect(response.status).toBe(401);
    });

    it('rejects invalid event IDs and zero, negative, fractional, or non-numeric ticket quantities with 400', async () => {
      const token = createToken('user', userId);
      const eventId = new mongoose.Types.ObjectId().toString();

      const badIdRes = await request(app)
        .post('/api/events/not-an-objectid/book')
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 2 });
      expect(badIdRes.status).toBe(400);

      for (const badTickets of [0, -3, 1.5, '2', null, undefined]) {
        const res = await request(app)
          .post(`/api/events/${eventId}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send({ tickets: badTickets });
        expect(res.status).toBe(400);
      }
    });

    it('rejects bookings for non-existent events (404), past events (400), and insufficient seats (409)', async () => {
      const token = createToken('user', userId);
      const eventId = new mongoose.Types.ObjectId().toString();

      jest.spyOn(Event, 'findOneAndUpdate').mockResolvedValue(null);
      jest.spyOn(Event, 'findById').mockResolvedValueOnce(null);
      expect(
        (
          await request(app)
            .post(`/api/events/${eventId}/book`)
            .set('Authorization', `Bearer ${token}`)
            .send({ tickets: 2 })
        ).status,
      ).toBe(404);

      jest
        .spyOn(Event, 'findById')
        .mockResolvedValueOnce(
          buildEventDoc({ dateTime: new Date(Date.now() - 60_000), availableSeats: 50 }) as never,
        );
      const pastRes = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 2 });
      expect(pastRes.status).toBe(400);
      expect(pastRes.body.message).toMatch(/past event/i);

      jest
        .spyOn(Event, 'findById')
        .mockResolvedValueOnce(buildEventDoc({ availableSeats: 1 }) as never);
      const insufficientRes = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 2 });
      expect(insufficientRes.status).toBe(409);
      expect(insufficientRes.body.message).toMatch(/not enough available seats/i);
    });

    it('books tickets atomically inside a MongoDB transaction, computes total price, decreases seats, and creates confirmed booking', async () => {
      const token = createToken('user', userId);
      const eventObjId = new mongoose.Types.ObjectId();
      const bookingObjId = new mongoose.Types.ObjectId();
      const reservedEvent = buildEventDoc({
        _id: eventObjId,
        id: eventObjId.toString(),
        price: 19.99,
        availableSeats: 7,
      });

      const reserveSpy = jest
        .spyOn(Event, 'findOneAndUpdate')
        .mockResolvedValueOnce(reservedEvent as never);

      const createSpy = jest.spyOn(Booking, 'create').mockImplementation(async (docs: unknown) => {
        const entries = Array.isArray(docs) ? docs : [docs];
        return entries.map((input) => ({
          _id: bookingObjId,
          id: bookingObjId.toString(),
          ...(input as Record<string, unknown>),
          createdAt: new Date('2026-12-12T09:00:00.000Z'),
          updatedAt: new Date('2026-12-12T09:00:00.000Z'),
        })) as never;
      });

      const response = await request(app)
        .post(`/api/events/${eventObjId.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 3 });

      expect(response.status).toBe(201);
      expect(mockSession.withTransaction).toHaveBeenCalledTimes(1);
      expect(mockSession.endSession).toHaveBeenCalledTimes(1);
      expect(reserveSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          _id: eventObjId.toString(),
          availableSeats: { $gte: 3 },
          dateTime: { $gt: expect.any(Date) },
        }),
        { $inc: { availableSeats: -3 } },
        { new: true, runValidators: true, session: mockSession },
      );
      expect(createSpy).toHaveBeenCalledWith(
        [
          expect.objectContaining({
            user: userId,
            event: eventObjId.toString(),
            tickets: 3,
            pricePerTicket: 19.99,
            totalPrice: 59.97,
            status: 'confirmed',
          }),
        ],
        { session: mockSession },
      );
      expect(response.body.data.booking).toMatchObject({
        id: bookingObjId.toString(),
        tickets: 3,
        pricePerTicket: 19.99,
        totalPrice: 59.97,
        status: 'confirmed',
      });
      expect(response.body.data.availableSeats).toBe(7);
    });

    it('aborts the transaction without non-atomic fallback writes if booking persistence fails', async () => {
      const token = createToken('user', userId);
      const eventObjId = new mongoose.Types.ObjectId();

      jest
        .spyOn(Event, 'findOneAndUpdate')
        .mockResolvedValueOnce(
          buildEventDoc({ _id: eventObjId, id: eventObjId.toString(), availableSeats: 8 }) as never,
        );
      jest.spyOn(Booking, 'create').mockRejectedValueOnce(new Error('DB write failure'));
      const nonTxRollbackSpy = jest.spyOn(Event, 'findByIdAndUpdate');

      const response = await request(app)
        .post(`/api/events/${eventObjId.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 2 });

      expect(response.status).toBe(500);
      expect(nonTxRollbackSpy).not.toHaveBeenCalled();
      expect(mockSession.endSession).toHaveBeenCalledTimes(1);
    });

    it('returns 503 with replica-set guidance when MongoDB runs as a standalone instance without transactions', async () => {
      const token = createToken('user', userId);
      const eventObjId = new mongoose.Types.ObjectId();
      const standaloneError = Object.assign(
        new Error('Transaction numbers are only allowed on a replica set member or mongos'),
        { code: 20, codeName: 'IllegalOperation' },
      );

      setupMockSession({
        withTransaction: jest.fn().mockRejectedValueOnce(standaloneError),
      });

      const response = await request(app)
        .post(`/api/events/${eventObjId.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 2 });

      expect(response.status).toBe(503);
      expect(response.body.message).toMatch(/replica set/i);
      expect(mockSession.endSession).toHaveBeenCalledTimes(1);
    });

    it('prevents overbooking under concurrent requests using atomic seat conditional checks', async () => {
      const token = createToken('user', userId);
      const eventObjId = new mongoose.Types.ObjectId();
      let sharedSeats = 4;

      jest
        .spyOn(Event, 'findOneAndUpdate')
        .mockImplementation((async (filter: unknown, update: unknown) => {
          const f = filter as { availableSeats?: { $gte?: number } };
          const u = update as { $inc?: { availableSeats?: number } };
          const required = f.availableSeats?.$gte ?? 0;
          const delta = u.$inc?.availableSeats ?? 0;

          if (sharedSeats >= required) {
            sharedSeats += delta;
            return buildEventDoc({
              _id: eventObjId,
              id: eventObjId.toString(),
              availableSeats: sharedSeats,
            });
          }
          return null;
        }) as never);

      jest
        .spyOn(Event, 'findById')
        .mockImplementation((async () =>
          buildEventDoc({
            _id: eventObjId,
            id: eventObjId.toString(),
            availableSeats: sharedSeats,
          })
        ) as never);

      jest.spyOn(Booking, 'create').mockImplementation(async (docs: unknown) => {
        const entries = Array.isArray(docs) ? docs : [docs];
        const mapped = entries.map((input) => {
          const bId = new mongoose.Types.ObjectId();
          return {
            _id: bId,
            id: bId.toString(),
            ...(input as Record<string, unknown>),
            createdAt: new Date(),
            updatedAt: new Date(),
          };
        });
        return (Array.isArray(docs) ? mapped : mapped[0]) as never;
      });

      const results = await Promise.all([
        request(app)
          .post(`/api/events/${eventObjId.toString()}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send({ tickets: 2 }),
        request(app)
          .post(`/api/events/${eventObjId.toString()}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send({ tickets: 2 }),
        request(app)
          .post(`/api/events/${eventObjId.toString()}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send({ tickets: 2 }),
      ]);

      const createdCount = results.filter((r) => r.status === 201).length;
      const conflictCount = results.filter((r) => r.status === 409).length;

      expect(createdCount).toBe(2);
      expect(conflictCount).toBe(1);
      expect(sharedSeats).toBe(0);
    });

    it('supports Idempotency-Key replay protection without duplicate bookings or duplicate seat deductions', async () => {
      const token = createToken('user', userId);
      const eventObjId = new mongoose.Types.ObjectId();
      const existingBookingId = new mongoose.Types.ObjectId();

      const badKeyRes = await request(app)
        .post(`/api/events/${eventObjId.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'x'.repeat(130))
        .send({ tickets: 2 });
      expect(badKeyRes.status).toBe(400);

      jest.spyOn(Booking, 'findOne').mockResolvedValueOnce({
        _id: existingBookingId,
        id: existingBookingId.toString(),
        user: userId,
        event: eventObjId.toString(),
        tickets: 2,
        pricePerTicket: 1500,
        totalPrice: 3000,
        status: 'confirmed',
        bookedAt: new Date('2026-12-12T09:00:00.000Z'),
        idempotencyKey: 'idem-abc-123',
      } as never);
      jest
        .spyOn(Event, 'findById')
        .mockResolvedValueOnce(buildEventDoc({ _id: eventObjId, availableSeats: 8 }) as never);
      const seatUpdateSpy = jest.spyOn(Event, 'findOneAndUpdate');
      const createSpy = jest.spyOn(Booking, 'create');

      const replayRes = await request(app)
        .post(`/api/events/${eventObjId.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'idem-abc-123')
        .send({ tickets: 2 });

      expect(replayRes.status).toBe(200);
      expect(replayRes.body.data.booking.id).toBe(existingBookingId.toString());
      expect(replayRes.body.data.availableSeats).toBe(8);
      expect(seatUpdateSpy).not.toHaveBeenCalled();
      expect(createSpy).not.toHaveBeenCalled();

      jest.spyOn(Booking, 'findOne').mockResolvedValueOnce(null).mockResolvedValueOnce({
        _id: existingBookingId,
        id: existingBookingId.toString(),
        user: userId,
        event: eventObjId.toString(),
        tickets: 2,
        pricePerTicket: 1500,
        totalPrice: 3000,
        status: 'confirmed',
        bookedAt: new Date('2026-12-12T09:00:00.000Z'),
      } as never);
      jest
        .spyOn(Event, 'findOneAndUpdate')
        .mockResolvedValueOnce(buildEventDoc({ _id: eventObjId, availableSeats: 8 }) as never);
      jest
        .spyOn(Booking, 'create')
        .mockRejectedValueOnce(Object.assign(new Error('E11000 duplicate'), { code: 11000 }));
      jest
        .spyOn(Event, 'findById')
        .mockResolvedValueOnce(buildEventDoc({ _id: eventObjId, availableSeats: 8 }) as never);

      const raceReplayRes = await request(app)
        .post(`/api/events/${eventObjId.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'idem-race-999')
        .send({ tickets: 2 });

      expect(raceReplayRes.status).toBe(200);
      expect(raceReplayRes.body.data.booking.id).toBe(existingBookingId.toString());
    });
  });

  describe('GET /api/bookings/me', () => {
    it('requires authentication (401)', async () => {
      const response = await request(app).get('/api/bookings/me');
      expect(response.status).toBe(401);
    });

    it('returns only the authenticated user bookings with populated event details', async () => {
      const token = createToken('user', userId);
      const eventDoc = buildEventDoc();
      const bookingId = new mongoose.Types.ObjectId();
      const bookingDoc = {
        _id: bookingId,
        id: bookingId.toString(),
        user: userId,
        event: eventDoc,
        tickets: 2,
        pricePerTicket: 1500,
        totalPrice: 3000,
        status: 'confirmed',
        bookedAt: new Date('2026-12-12T09:00:00.000Z'),
      };

      const sortMock = jest.fn().mockResolvedValueOnce([bookingDoc]);
      const populateMock = jest.fn().mockReturnValueOnce({ sort: sortMock });
      const findSpy = jest
        .spyOn(Booking, 'find')
        .mockReturnValueOnce({ populate: populateMock } as never);

      const response = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(findSpy).toHaveBeenCalledWith({ user: userId });
      expect(populateMock).toHaveBeenCalledWith('event');
      expect(sortMock).toHaveBeenCalledWith({ bookedAt: -1 });
      expect(response.body.data.bookings).toHaveLength(1);
      expect(response.body.data.bookings[0]).toMatchObject({
        id: bookingId.toString(),
        tickets: 2,
        pricePerTicket: 1500,
        totalPrice: 3000,
        status: 'confirmed',
        event: expect.objectContaining({
          eventCode: 'EVT-2026-01',
          name: 'Incubyte Tech Summit',
        }),
      });
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('enforces authentication (401), valid booking ID (400), existence (404), and ownership (403)', async () => {
      const bookingId = new mongoose.Types.ObjectId().toString();

      expect((await request(app).post(`/api/bookings/${bookingId}/cancel`)).status).toBe(401);

      const token = createToken('user', userId);
      expect(
        (
          await request(app)
            .post('/api/bookings/bad-id/cancel')
            .set('Authorization', `Bearer ${token}`)
        ).status,
      ).toBe(400);

      jest.spyOn(Booking, 'findById').mockResolvedValueOnce(null);
      expect(
        (
          await request(app)
            .post(`/api/bookings/${bookingId}/cancel`)
            .set('Authorization', `Bearer ${token}`)
        ).status,
      ).toBe(404);

      jest.spyOn(Booking, 'findById').mockResolvedValueOnce({
        _id: bookingId,
        user: otherUserId,
        event: new mongoose.Types.ObjectId(),
        tickets: 2,
        status: 'confirmed',
      } as never);
      expect(
        (
          await request(app)
            .post(`/api/bookings/${bookingId}/cancel`)
            .set('Authorization', `Bearer ${token}`)
        ).status,
      ).toBe(403);
    });

    it('rejects already-cancelled bookings (409) and cancellations after event starts (400)', async () => {
      const token = createToken('user', userId);
      const bookingId = new mongoose.Types.ObjectId().toString();
      const eventId = new mongoose.Types.ObjectId();
      const bookingUpdateSpy = jest.spyOn(Booking, 'findOneAndUpdate');
      const seatRestoreSpy = jest.spyOn(Event, 'findOneAndUpdate');

      jest.spyOn(Booking, 'findById').mockResolvedValueOnce({
        _id: bookingId,
        user: userId,
        event: eventId,
        tickets: 2,
        status: 'cancelled',
      } as never);

      const alreadyCancelledRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${token}`);
      expect(alreadyCancelledRes.status).toBe(409);
      expect(bookingUpdateSpy).not.toHaveBeenCalled();
      expect(seatRestoreSpy).not.toHaveBeenCalled();

      jest.spyOn(Booking, 'findById').mockResolvedValueOnce({
        _id: bookingId,
        user: userId,
        event: eventId,
        tickets: 2,
        status: 'confirmed',
      } as never);
      jest
        .spyOn(Event, 'findById')
        .mockResolvedValueOnce(
          buildEventDoc({ _id: eventId, dateTime: new Date(Date.now() - 60_000) }) as never,
        );

      const startedEventRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${token}`);
      expect(startedEventRes.status).toBe(400);
      expect(bookingUpdateSpy).not.toHaveBeenCalled();
      expect(seatRestoreSpy).not.toHaveBeenCalled();
    });

    it('aborts cancellation transaction cleanly if the event starts or disappears before seat restoration commits', async () => {
      const token = createToken('user', userId);
      const bookingId = new mongoose.Types.ObjectId().toString();
      const eventObjId = new mongoose.Types.ObjectId();

      jest.spyOn(Booking, 'findById').mockResolvedValueOnce({
        _id: bookingId,
        user: userId,
        event: eventObjId,
        tickets: 2,
        status: 'confirmed',
      } as never);

      jest
        .spyOn(Event, 'findById')
        .mockResolvedValueOnce(buildEventDoc({ _id: eventObjId }) as never)
        .mockResolvedValueOnce(
          buildEventDoc({ _id: eventObjId, dateTime: new Date(Date.now() - 1000) }) as never,
        );

      jest.spyOn(Booking, 'findOneAndUpdate').mockResolvedValueOnce({
        _id: bookingId,
        id: bookingId,
        user: userId,
        event: eventObjId,
        tickets: 2,
        pricePerTicket: 1500,
        totalPrice: 3000,
        status: 'cancelled',
        bookedAt: new Date(),
        cancelledAt: new Date(),
      } as never);

      jest.spyOn(Event, 'findOneAndUpdate').mockResolvedValueOnce(null);
      const nonTxRevertSpy = jest.spyOn(Booking, 'findByIdAndUpdate');

      const response = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(400);
      expect(nonTxRevertSpy).not.toHaveBeenCalled();
      expect(mockSession.endSession).toHaveBeenCalledTimes(1);
    });

    it('cancels confirmed booking atomically inside a transaction and restores seats at most once under concurrent requests', async () => {
      const token = createToken('user', userId);
      const bookingId = new mongoose.Types.ObjectId().toString();
      const eventObjId = new mongoose.Types.ObjectId();

      let currentStatus: 'confirmed' | 'cancelled' = 'confirmed';
      let currentSeats = 8;

      jest.spyOn(Booking, 'findById').mockImplementation((async () => ({
        _id: bookingId,
        id: bookingId,
        user: userId,
        event: eventObjId,
        tickets: 2,
        pricePerTicket: 1500,
        totalPrice: 3000,
        status: currentStatus,
        bookedAt: new Date('2026-12-12T09:00:00.000Z'),
      })) as never);

      jest.spyOn(Event, 'findById').mockResolvedValue(
        buildEventDoc({
          _id: eventObjId,
          id: eventObjId.toString(),
          availableSeats: currentSeats,
        }) as never,
      );

      jest
        .spyOn(Booking, 'findOneAndUpdate')
        .mockImplementation((async (filter: unknown, _update: unknown, options: unknown) => {
          const f = filter as { status?: string };
          expect(options).toEqual(expect.objectContaining({ new: true, session: mockSession }));
          if (currentStatus === f.status) {
            currentStatus = 'cancelled';
            return {
              _id: bookingId,
              id: bookingId,
              user: userId,
              event: eventObjId,
              tickets: 2,
              pricePerTicket: 1500,
              totalPrice: 3000,
              status: 'cancelled',
              bookedAt: new Date('2026-12-12T09:00:00.000Z'),
              cancelledAt: new Date(),
            };
          }
          return null;
        }) as never);

      const restoreSpy = jest
        .spyOn(Event, 'findOneAndUpdate')
        .mockImplementation((async (filter: unknown, update: unknown, options: unknown) => {
          const f = filter as { _id?: string; dateTime?: { $gt?: Date } };
          const u = update as { $inc?: { availableSeats?: number } };
          expect(f._id).toBe(eventObjId.toString());
          expect(f.dateTime?.$gt).toBeInstanceOf(Date);
          expect(options).toEqual(expect.objectContaining({ new: true, session: mockSession }));
          currentSeats += u.$inc?.availableSeats ?? 0;
          return buildEventDoc({
            _id: eventObjId,
            id: eventObjId.toString(),
            availableSeats: currentSeats,
          });
        }) as never);

      const results = await Promise.all([
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${token}`),
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${token}`),
      ]);

      const successResults = results.filter((r) => r.status === 200);
      const conflictResults = results.filter((r) => r.status === 409);

      expect(successResults).toHaveLength(1);
      expect(conflictResults).toHaveLength(1);
      expect(restoreSpy).toHaveBeenCalledTimes(1);
      expect(currentSeats).toBe(10);
      expect(successResults[0]?.body.data.booking.status).toBe('cancelled');
      expect(successResults[0]?.body.data.availableSeats).toBe(10);
    });
  });
});
