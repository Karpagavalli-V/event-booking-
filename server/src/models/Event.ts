import mongoose, { Schema, type HydratedDocument } from 'mongoose';
import { EVENT_VALIDATION } from '../utils/validation';

export interface IEvent {
  eventCode: string;
  name: string;
  venue: string;
  city?: string;
  category: string;
  description?: string;
  dateTime: Date;
  price: number;
  availableSeats: number;
  isFeatured?: boolean;
  isTrending?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type EventDocument = HydratedDocument<IEvent>;

const eventSchema = new Schema<IEvent>(
  {
    eventCode: {
      type: String,
      required: [true, 'Event code is required.'],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [
        EVENT_VALIDATION.MIN_CODE_LENGTH,
        `Event code must be at least ${EVENT_VALIDATION.MIN_CODE_LENGTH} characters long.`,
      ],
      maxlength: [
        EVENT_VALIDATION.MAX_CODE_LENGTH,
        `Event code must be at most ${EVENT_VALIDATION.MAX_CODE_LENGTH} characters long.`,
      ],
    },
    name: {
      type: String,
      required: [true, 'Event name is required.'],
      trim: true,
      minlength: [
        EVENT_VALIDATION.MIN_NAME_LENGTH,
        `Event name must be at least ${EVENT_VALIDATION.MIN_NAME_LENGTH} characters long.`,
      ],
      maxlength: [
        EVENT_VALIDATION.MAX_NAME_LENGTH,
        `Event name must be at most ${EVENT_VALIDATION.MAX_NAME_LENGTH} characters long.`,
      ],
    },
    venue: {
      type: String,
      required: [true, 'Venue is required.'],
      trim: true,
      minlength: [
        EVENT_VALIDATION.MIN_VENUE_LENGTH,
        `Venue must be at least ${EVENT_VALIDATION.MIN_VENUE_LENGTH} characters long.`,
      ],
      maxlength: [
        EVENT_VALIDATION.MAX_VENUE_LENGTH,
        `Venue must be at most ${EVENT_VALIDATION.MAX_VENUE_LENGTH} characters long.`,
      ],
    },
    city: {
      type: String,
      required: false,
      trim: true,
      maxlength: [
        EVENT_VALIDATION.MAX_CITY_LENGTH,
        `City must be at most ${EVENT_VALIDATION.MAX_CITY_LENGTH} characters long.`,
      ],
    },
    category: {
      type: String,
      required: [true, 'Category is required.'],
      trim: true,
      minlength: [
        EVENT_VALIDATION.MIN_CATEGORY_LENGTH,
        `Category must be at least ${EVENT_VALIDATION.MIN_CATEGORY_LENGTH} characters long.`,
      ],
      maxlength: [
        EVENT_VALIDATION.MAX_CATEGORY_LENGTH,
        `Category must be at most ${EVENT_VALIDATION.MAX_CATEGORY_LENGTH} characters long.`,
      ],
    },
    description: {
      type: String,
      required: false,
      trim: true,
      maxlength: [
        EVENT_VALIDATION.MAX_DESCRIPTION_LENGTH,
        `Description must be at most ${EVENT_VALIDATION.MAX_DESCRIPTION_LENGTH} characters long.`,
      ],
    },
    dateTime: {
      type: Date,
      required: [true, 'Event date and time are required.'],
      index: true,
    },
    price: {
      type: Number,
      required: [true, 'Ticket price is required.'],
      min: [0, 'Ticket price cannot be negative.'],
    },
    availableSeats: {
      type: Number,
      required: [true, 'Available seats are required.'],
      min: [0, 'Available seats cannot be negative.'],
      validate: {
        validator: Number.isInteger,
        message: 'Available seats must be a whole number.',
      },
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isTrending: {
      type: Boolean,
      default: false,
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
        delete ret.__v;
        return ret;
      },
    },
  },
);

eventSchema.index({ category: 1, dateTime: 1 });
eventSchema.index({ city: 1, dateTime: 1 });

export const Event = mongoose.model<IEvent>('Event', eventSchema);
