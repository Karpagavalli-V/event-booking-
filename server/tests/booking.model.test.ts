import mongoose from 'mongoose';
import { Booking } from '../src/models/Booking';

describe('Booking Model Schema', () => {
  it('validates a complete confirmed booking with defaults and toJSON cleanup', () => {
    const userId = new mongoose.Types.ObjectId();
    const eventId = new mongoose.Types.ObjectId();

    const booking = new Booking({
      user: userId,
      event: eventId,
      tickets: 2,
      pricePerTicket: 1500,
      totalPrice: 3000,
    });

    const error = booking.validateSync();

    expect(error).toBeUndefined();
    expect(booking.status).toBe('confirmed');
    expect(booking.bookedAt).toBeInstanceOf(Date);

    const json = booking.toJSON() as unknown as Record<string, unknown>;
    expect(json.id).toBeDefined();
    expect(json._id).toBeUndefined();
    expect(json.__v).toBeUndefined();
    expect(json.status).toBe('confirmed');
  });

  it('requires user, event, tickets, pricePerTicket, and totalPrice', () => {
    const booking = new Booking({});
    const error = booking.validateSync();

    expect(error).toBeDefined();
    expect(error?.errors.user).toBeDefined();
    expect(error?.errors.event).toBeDefined();
    expect(error?.errors.tickets).toBeDefined();
    expect(error?.errors.pricePerTicket).toBeDefined();
    expect(error?.errors.totalPrice).toBeDefined();
  });

  it('rejects zero, negative, or fractional tickets, negative prices, and invalid status', () => {
    const booking = new Booking({
      user: new mongoose.Types.ObjectId(),
      event: new mongoose.Types.ObjectId(),
      tickets: 1.5,
      pricePerTicket: -10,
      totalPrice: -15,
      status: 'pending',
    });

    const error = booking.validateSync();

    expect(error).toBeDefined();
    expect(error?.errors.tickets).toBeDefined();
    expect(error?.errors.pricePerTicket).toBeDefined();
    expect(error?.errors.totalPrice).toBeDefined();
    expect(error?.errors.status).toBeDefined();

    const zeroTickets = new Booking({
      user: new mongoose.Types.ObjectId(),
      event: new mongoose.Types.ObjectId(),
      tickets: 0,
      pricePerTicket: 100,
      totalPrice: 0,
    });
    expect(zeroTickets.validateSync()?.errors.tickets).toBeDefined();
  });

  it('stores optional idempotencyKey and excludes it cleanly when omitted', () => {
    const withKey = new Booking({
      user: new mongoose.Types.ObjectId(),
      event: new mongoose.Types.ObjectId(),
      tickets: 1,
      pricePerTicket: 200,
      totalPrice: 200,
      idempotencyKey: '  req-uuid-123  ',
    });
    expect(withKey.validateSync()).toBeUndefined();
    expect(withKey.idempotencyKey).toBe('req-uuid-123');
    const json = withKey.toJSON() as unknown as Record<string, unknown>;
    expect(json.idempotencyKey).toBeUndefined();
  });
});
