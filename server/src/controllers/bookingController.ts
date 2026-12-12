import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../middleware/errorHandler';
import {
  bookEventTickets,
  cancelUserBooking,
  getUserBookings,
} from '../services/bookingService';

function getParamId(req: Request): string {
  const id = req.params.id;
  return Array.isArray(id) ? (id[0] ?? '') : (id ?? '');
}

function getAuthenticatedUserId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError('Authentication required.', 401);
  }
  return req.user.id;
}

export async function bookEventHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getAuthenticatedUserId(req);
    const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as {
      tickets?: unknown;
    };

    const rawIdempotencyKey = req.headers['idempotency-key'];
    const idempotencyKey = Array.isArray(rawIdempotencyKey)
      ? rawIdempotencyKey[0]
      : rawIdempotencyKey;

    const { idempotentReplay, ...data } = await bookEventTickets(
      userId,
      getParamId(req),
      body.tickets,
      idempotencyKey,
    );

    res.status(idempotentReplay ? 200 : 201).json({
      success: true,
      message: idempotentReplay
        ? 'Booking already confirmed (idempotent replay)'
        : 'Tickets booked successfully',
      data,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMyBookingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getAuthenticatedUserId(req);
    const bookings = await getUserBookings(userId);

    res.status(200).json({
      success: true,
      data: { bookings },
    });
  } catch (error) {
    next(error);
  }
}

export async function cancelBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getAuthenticatedUserId(req);
    const result = await cancelUserBooking(userId, getParamId(req));

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
