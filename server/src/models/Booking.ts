import mongoose, { Schema, type HydratedDocument, type Types } from 'mongoose';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface IBooking {
  user: Types.ObjectId;
  event: Types.ObjectId;
  tickets: number;
  pricePerTicket: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
  cancelledAt?: Date;
  idempotencyKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type BookingDocument = HydratedDocument<IBooking>;

const bookingSchema = new Schema<IBooking>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required.'],
      index: true,
    },
    event: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event reference is required.'],
      index: true,
    },
    tickets: {
      type: Number,
      required: [true, 'Number of tickets is required.'],
      min: [1, 'At least 1 ticket must be booked.'],
      validate: {
        validator: Number.isInteger,
        message: 'Tickets must be a positive whole number.',
      },
    },
    pricePerTicket: {
      type: Number,
      required: [true, 'Ticket price at booking time is required.'],
      min: [0, 'Ticket price cannot be negative.'],
    },
    totalPrice: {
      type: Number,
      required: [true, 'Total price is required.'],
      min: [0, 'Total price cannot be negative.'],
    },
    bookedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    status: {
      type: String,
      enum: {
        values: ['confirmed', 'cancelled'],
        message: 'Booking status must be confirmed or cancelled.',
      },
      required: true,
      default: 'confirmed',
    },
    cancelledAt: {
      type: Date,
      required: false,
    },
    idempotencyKey: {
      type: String,
      required: false,
      trim: true,
      maxlength: [128, 'Idempotency-Key must be at most 128 characters long.'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        if (ret._id !== undefined) {
          ret.id = String(ret._id);
          delete ret._id;
        }
        delete ret.idempotencyKey;
        delete ret.__v;
        return ret;
      },
    },
  },
);

bookingSchema.index({ user: 1, bookedAt: -1 });
bookingSchema.index(
  { user: 1, event: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string' } },
  },
);

export const Booking = mongoose.model<IBooking>('Booking', bookingSchema);
