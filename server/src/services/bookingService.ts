import mongoose, { type ClientSession } from 'mongoose';
import { AppError } from '../middleware/errorHandler';
import { Booking, type BookingStatus } from '../models/Booking';
import { Event } from '../models/Event';
import {
  assertPositiveInteger,
  assertValidObjectId,
  isMongoDuplicateKeyError,
} from '../utils/validation';

/**
 * Concurrency, Crash-Safety & MongoDB Deployment Requirements:
 * Both booking creation (`bookEventTickets`) and cancellation (`cancelUserBooking`) execute inside
 * multi-document MongoDB ACID transactions (`mongoose.startSession()` + `session.withTransaction()`).
 *
 * - Requires a MongoDB replica set (standard on MongoDB Atlas clusters configured via `MONGODB_URI`,
 *   or a local `mongod --replSet` instance).
 * - Standalone `mongod` instances without replication do not support multi-document transactions;
 *   standalone transaction errors (code 20 / IllegalOperation) are mapped explicitly to HTTP 503
 *   rather than silently downgrading to non-atomic compensating writes.
 * - Remaining distributed-system limitation: `POST /api/events/:id/book` does not yet enforce client
 *   `Idempotency-Key` headers, so if a client retries after a post-commit network/server response drop,
 *   the committed transaction stays consistent (seats match bookings) but the retry creates another
 *   separate booking while seats remain.
 */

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

export interface BookingDto {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  pricePerTicket: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt?: string;
}

export interface BookingWithEventDto extends BookingDto {
  event: BookingEventSummary | null;
}

export interface BookTicketsResult {
  booking: BookingDto;
  availableSeats: number;
  idempotentReplay?: boolean;
}

export interface CancelBookingResult {
  booking: BookingDto;
  availableSeats: number;
}

function roundCurrency(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function extractRefId(ref: unknown): string {
  if (typeof ref === 'object' && ref !== null && '_id' in ref) {
    return String((ref as { _id: unknown })._id);
  }
  return String(ref);
}

function toBookingDto(booking: {
  _id?: unknown;
  id?: string;
  user: unknown;
  event: unknown;
  tickets: number;
  pricePerTicket: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt?: Date;
}): BookingDto {
  const dto: BookingDto = {
    id: booking.id ?? String(booking._id),
    userId: extractRefId(booking.user),
    eventId: extractRefId(booking.event),
    tickets: booking.tickets,
    pricePerTicket: booking.pricePerTicket,
    totalPrice: booking.totalPrice,
    status: booking.status,
    bookedAt: new Date(booking.bookedAt).toISOString(),
  };

  if (booking.cancelledAt) {
    dto.cancelledAt = new Date(booking.cancelledAt).toISOString();
  }

  return dto;
}

function toEventSummary(event: unknown): BookingEventSummary | null {
  if (typeof event !== 'object' || event === null || !('name' in event)) {
    return null;
  }

  const doc = event as {
    _id?: unknown;
    id?: string;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: Date;
    price: number;
    availableSeats: number;
  };

  return {
    id: doc.id ?? String(doc._id),
    eventCode: doc.eventCode,
    name: doc.name,
    venue: doc.venue,
    category: doc.category,
    dateTime: new Date(doc.dateTime).toISOString(),
    price: doc.price,
    availableSeats: doc.availableSeats,
  };
}

function isStandaloneTransactionError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const candidate = error as { code?: unknown; codeName?: unknown; message?: unknown };
  const message = typeof candidate.message === 'string' ? candidate.message : '';

  if (/Transaction numbers are only allowed on a replica set/i.test(message)) {
    return true;
  }

  return (
    (candidate.code === 20 || candidate.codeName === 'IllegalOperation') &&
    /transaction|replica set/i.test(message)
  );
}

async function runInTransaction<T>(
  operation: (session: ClientSession) => Promise<T>,
): Promise<T> {
  const session = await mongoose.startSession();
  let result!: T;
  let hasResult = false;

  try {
    await session.withTransaction(async () => {
      result = await operation(session);
      hasResult = true;
    });

    if (!hasResult) {
      throw new AppError('Transaction completed without producing a result.', 500);
    }

    return result;
  } catch (error) {
    if (isStandaloneTransactionError(error)) {
      throw new AppError(
        'MongoDB multi-document transactions require a replica set (such as MongoDB Atlas or a local mongod started with --replSet).',
        503,
      );
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

function parseOptionalIdempotencyKey(rawKey: unknown): string | undefined {
  if (rawKey === undefined) {
    return undefined;
  }
  if (typeof rawKey !== 'string') {
    throw new AppError('Idempotency-Key must be a non-empty string up to 128 characters.', 400);
  }
  const trimmed = rawKey.trim();
  if (trimmed.length === 0 || trimmed.length > 128) {
    throw new AppError('Idempotency-Key must be a non-empty string up to 128 characters.', 400);
  }
  return trimmed;
}

export async function bookEventTickets(
  userId: string,
  eventId: string,
  rawTickets: unknown,
  rawIdempotencyKey?: unknown,
): Promise<BookTicketsResult> {
  assertValidObjectId(userId, 'Authentication required.', 401);
  assertValidObjectId(eventId, 'Invalid event ID.', 400);

  const tickets = assertPositiveInteger(
    rawTickets,
    'Tickets must be a positive whole number.',
  );
  const idempotencyKey = parseOptionalIdempotencyKey(rawIdempotencyKey);

  try {
    return await runInTransaction(async (session) => {
      if (idempotencyKey) {
        const existingBooking = await Booking.findOne(
          { user: userId, event: eventId, idempotencyKey },
          null,
          { session },
        );
        if (existingBooking) {
          const currentEvent = await Event.findById(eventId, null, { session });
          return {
            booking: toBookingDto(existingBooking),
            availableSeats: currentEvent?.availableSeats ?? 0,
            idempotentReplay: true,
          };
        }
      }

      const now = new Date();
      const reservedEvent = await Event.findOneAndUpdate(
        {
          _id: eventId,
          dateTime: { $gt: now },
          availableSeats: { $gte: tickets },
        },
        { $inc: { availableSeats: -tickets } },
        { new: true, runValidators: true, session },
      );

      if (!reservedEvent) {
        const existingEvent = await Event.findById(eventId, null, { session });
        if (!existingEvent) {
          throw new AppError('Event not found.', 404);
        }
        if (new Date(existingEvent.dateTime).getTime() <= now.getTime()) {
          throw new AppError('Cannot book tickets for a past event.', 400);
        }
        throw new AppError('Not enough available seats.', 409);
      }

      const pricePerTicket = reservedEvent.price;
      const totalPrice = roundCurrency(tickets * pricePerTicket);

      const [createdBooking] = await Booking.create(
        [
          {
            user: userId,
            event: eventId,
            tickets,
            pricePerTicket,
            totalPrice,
            bookedAt: new Date(),
            status: 'confirmed',
            ...(idempotencyKey ? { idempotencyKey } : {}),
          },
        ],
        { session },
      );

      if (!createdBooking) {
        throw new AppError('Failed to persist booking record.', 500);
      }

      return {
        booking: toBookingDto(createdBooking),
        availableSeats: reservedEvent.availableSeats,
      };
    });
  } catch (error) {
    if (idempotencyKey && isMongoDuplicateKeyError(error)) {
      const existingBooking = await Booking.findOne({
        user: userId,
        event: eventId,
        idempotencyKey,
      });
      if (existingBooking) {
        const currentEvent = await Event.findById(eventId);
        return {
          booking: toBookingDto(existingBooking),
          availableSeats: currentEvent?.availableSeats ?? 0,
          idempotentReplay: true,
        };
      }
    }
    throw error;
  }
}

export async function getUserBookings(userId: string): Promise<BookingWithEventDto[]> {
  assertValidObjectId(userId, 'Authentication required.', 401);

  const bookings = await Booking.find({ user: userId })
    .populate('event')
    .sort({ bookedAt: -1 });

  return bookings.map((booking) => ({
    ...toBookingDto(booking),
    event: toEventSummary(booking.event),
  }));
}

export async function cancelUserBooking(
  userId: string,
  bookingId: string,
): Promise<CancelBookingResult> {
  assertValidObjectId(userId, 'Authentication required.', 401);
  assertValidObjectId(bookingId, 'Invalid booking ID.', 400);

  return runInTransaction(async (session) => {
    const existingBooking = await Booking.findById(bookingId, null, { session });
    if (!existingBooking) {
      throw new AppError('Booking not found.', 404);
    }

    if (extractRefId(existingBooking.user) !== userId) {
      throw new AppError('Forbidden: You can only cancel your own bookings.', 403);
    }

    if (existingBooking.status === 'cancelled') {
      throw new AppError('Booking is already cancelled.', 409);
    }

    const eventId = extractRefId(existingBooking.event);
    const eventDoc = await Event.findById(eventId, null, { session });
    if (!eventDoc) {
      throw new AppError('Associated event not found.', 404);
    }

    const cancellationTime = new Date();
    if (new Date(eventDoc.dateTime).getTime() <= cancellationTime.getTime()) {
      throw new AppError('Cannot cancel a booking after the event has started.', 400);
    }

    const cancelledBooking = await Booking.findOneAndUpdate(
      {
        _id: bookingId,
        user: userId,
        status: 'confirmed',
      },
      {
        $set: {
          status: 'cancelled',
          cancelledAt: cancellationTime,
        },
      },
      { new: true, session },
    );

    if (!cancelledBooking) {
      throw new AppError('Booking is already cancelled.', 409);
    }

    const restoredEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        dateTime: { $gt: cancellationTime },
      },
      { $inc: { availableSeats: cancelledBooking.tickets } },
      { new: true, session },
    );

    if (!restoredEvent) {
      const refreshedEvent = await Event.findById(eventId, null, { session });
      if (!refreshedEvent) {
        throw new AppError('Associated event not found.', 404);
      }
      throw new AppError('Cannot cancel a booking after the event has started.', 400);
    }

    return {
      booking: toBookingDto(cancelledBooking),
      availableSeats: restoredEvent.availableSeats,
    };
  });
}
