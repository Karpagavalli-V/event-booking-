import mongoose from 'mongoose';
import { AppError } from '../middleware/errorHandler';
import { Event, type EventDocument } from '../models/Event';
import { EVENT_VALIDATION, isMongoDuplicateKeyError } from '../utils/validation';

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const NAIVE_ISO_DATETIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/;

function parseCalendarDateUtc(value: string, endOfDay = false): Date | null {
  const match = DATE_ONLY_PATTERN.exec(value);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(
    endOfDay
      ? Date.UTC(year, month - 1, day, 23, 59, 59, 999)
      : Date.UTC(year, month - 1, day, 0, 0, 0, 0),
  );

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new AppError('Invalid calendar date.', 400);
  }

  return parsed;
}

function parseDateConsistentUtc(raw: string, endOfDay = false): Date {
  const trimmed = raw.trim();
  const calendarDate = parseCalendarDateUtc(trimmed, endOfDay);
  if (calendarDate) {
    return calendarDate;
  }

  const normalized = NAIVE_ISO_DATETIME_PATTERN.test(trimmed) ? `${trimmed}Z` : trimmed;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError('Invalid date format.', 400);
  }

  return parsed;
}

export interface EventInput {
  eventCode?: unknown;
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  dateTime?: unknown;
  price?: unknown;
  availableSeats?: unknown;
}

export interface ValidatedEventData {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  price: number;
  availableSeats: number;
}

export interface EventDto {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  price: number;
  availableSeats: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventSearchQuery {
  q?: unknown;
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  startDate?: unknown;
  endDate?: unknown;
  minPrice?: unknown;
  maxPrice?: unknown;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function requireTextField(
  raw: unknown,
  label: string,
  minLen: number,
  maxLen: number,
): string {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (value.length < minLen || value.length > maxLen) {
    throw new AppError(
      `${label} must be between ${minLen} and ${maxLen} characters long.`,
      400,
    );
  }
  return value;
}

function parseFutureDate(rawDate: unknown): Date {
  if (typeof rawDate !== 'string' && !(rawDate instanceof Date)) {
    throw new AppError('Valid event date and time are required.', 400);
  }

  let parsed: Date;
  if (rawDate instanceof Date) {
    parsed = new Date(rawDate.getTime());
    if (Number.isNaN(parsed.getTime())) {
      throw new AppError('Please provide a valid event date and time.', 400);
    }
  } else {
    try {
      parsed = parseDateConsistentUtc(rawDate, false);
    } catch {
      throw new AppError('Please provide a valid event date and time.', 400);
    }
  }

  if (parsed.getTime() <= Date.now()) {
    throw new AppError('Event date and time must be in the future.', 400);
  }

  return parsed;
}

function parsePrice(rawPrice: unknown): number {
  if (typeof rawPrice !== 'number' || !Number.isFinite(rawPrice) || rawPrice < 0) {
    throw new AppError('Ticket price must be a non-negative number.', 400);
  }
  return rawPrice;
}

function parseAvailableSeats(rawSeats: unknown): number {
  if (
    typeof rawSeats !== 'number' ||
    !Number.isInteger(rawSeats) ||
    rawSeats < 0
  ) {
    throw new AppError('Available seats must be a non-negative whole number.', 400);
  }
  return rawSeats;
}

function validateEventInput(input: EventInput): ValidatedEventData {
  const eventCode = requireTextField(
    input.eventCode,
    'Event code',
    EVENT_VALIDATION.MIN_CODE_LENGTH,
    EVENT_VALIDATION.MAX_CODE_LENGTH,
  ).toUpperCase();
  const name = requireTextField(
    input.name,
    'Event name',
    EVENT_VALIDATION.MIN_NAME_LENGTH,
    EVENT_VALIDATION.MAX_NAME_LENGTH,
  );
  const venue = requireTextField(
    input.venue,
    'Venue',
    EVENT_VALIDATION.MIN_VENUE_LENGTH,
    EVENT_VALIDATION.MAX_VENUE_LENGTH,
  );
  const category = requireTextField(
    input.category,
    'Category',
    EVENT_VALIDATION.MIN_CATEGORY_LENGTH,
    EVENT_VALIDATION.MAX_CATEGORY_LENGTH,
  );
  const dateTime = parseFutureDate(input.dateTime);
  const price = parsePrice(input.price);
  const availableSeats = parseAvailableSeats(input.availableSeats);

  return {
    eventCode,
    name,
    venue,
    category,
    dateTime,
    price,
    availableSeats,
  };
}

function assertValidObjectId(id: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid event ID.', 400);
  }
}

function toEventDto(
  event: Pick<
    EventDocument,
    | 'id'
    | '_id'
    | 'eventCode'
    | 'name'
    | 'venue'
    | 'category'
    | 'dateTime'
    | 'price'
    | 'availableSeats'
    | 'createdAt'
    | 'updatedAt'
  >,
): EventDto {
  return {
    id: event.id ?? String(event._id),
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: new Date(event.dateTime).toISOString(),
    price: event.price,
    availableSeats: event.availableSeats,
    createdAt: new Date(event.createdAt).toISOString(),
    updatedAt: new Date(event.updatedAt).toISOString(),
  };
}

function parseOptionalStringParam(raw: unknown, paramName: string): string | undefined {
  if (raw === undefined) {
    return undefined;
  }
  if (typeof raw !== 'string') {
    throw new AppError(`Invalid query parameter: ${paramName}.`, 400);
  }
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseOptionalQueryDate(
  raw: unknown,
  paramName: string,
  expandDateOnlyToEndOfDay = false,
): Date | undefined {
  const value = parseOptionalStringParam(raw, paramName);
  if (!value) {
    return undefined;
  }

  try {
    return parseDateConsistentUtc(value, expandDateOnlyToEndOfDay);
  } catch {
    throw new AppError(`Invalid ${paramName} date format.`, 400);
  }
}

function parseOptionalNonNegativeNumber(
  raw: unknown,
  paramName: string,
): number | undefined {
  const value = parseOptionalStringParam(raw, paramName);
  if (value === undefined) {
    return undefined;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new AppError(`${paramName} must be a non-negative number.`, 400);
  }

  return parsed;
}

export async function createEvent(input: EventInput): Promise<EventDto> {
  const data = validateEventInput(input);

  const existing = await Event.findOne({ eventCode: data.eventCode });
  if (existing) {
    throw new AppError('Event code already exists.', 409);
  }

  try {
    const created = await Event.create(data);
    return toEventDto(created);
  } catch (error) {
    if (isMongoDuplicateKeyError(error)) {
      throw new AppError('Event code already exists.', 409);
    }
    throw error;
  }
}

export async function listUpcomingEvents(): Promise<EventDto[]> {
  const now = new Date();
  const events = await Event.find({ dateTime: { $gt: now } }).sort({ dateTime: 1 });
  return events.map(toEventDto);
}

export async function searchEvents(query: EventSearchQuery): Promise<EventDto[]> {
  const q = parseOptionalStringParam(query.q, 'q');
  const name = parseOptionalStringParam(query.name, 'name');
  const venue = parseOptionalStringParam(query.venue, 'venue');
  const category = parseOptionalStringParam(query.category, 'category');
  const startDate = parseOptionalQueryDate(query.startDate, 'startDate', false);
  const endDate = parseOptionalQueryDate(query.endDate, 'endDate', true);
  const minPrice = parseOptionalNonNegativeNumber(query.minPrice, 'minPrice');
  const maxPrice = parseOptionalNonNegativeNumber(query.maxPrice, 'maxPrice');

  if (startDate && endDate && startDate.getTime() > endDate.getTime()) {
    throw new AppError('startDate cannot be after endDate.', 400);
  }
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new AppError('minPrice cannot be greater than maxPrice.', 400);
  }

  const filter: Record<string, unknown> = {};

  if (q) {
    const pattern = new RegExp(escapeRegExp(q), 'i');
    filter.$or = [{ name: pattern }, { venue: pattern }, { category: pattern }];
  }
  if (name) {
    filter.name = new RegExp(escapeRegExp(name), 'i');
  }
  if (venue) {
    filter.venue = new RegExp(escapeRegExp(venue), 'i');
  }
  if (category) {
    filter.category = new RegExp(escapeRegExp(category), 'i');
  }

  const now = new Date();
  const dateFilter: Record<string, Date> = { $gt: now };
  if (startDate && startDate.getTime() > now.getTime()) {
    dateFilter.$gte = startDate;
  }
  if (endDate) {
    dateFilter.$lte = endDate;
  }
  filter.dateTime = dateFilter;

  if (minPrice !== undefined || maxPrice !== undefined) {
    const priceFilter: Record<string, number> = {};
    if (minPrice !== undefined) {
      priceFilter.$gte = minPrice;
    }
    if (maxPrice !== undefined) {
      priceFilter.$lte = maxPrice;
    }
    filter.price = priceFilter;
  }

  const events = await Event.find(filter).sort({ dateTime: 1 });
  return events.map(toEventDto);
}

export async function updateEvent(id: string, input: EventInput): Promise<EventDto> {
  assertValidObjectId(id);
  const data = validateEventInput(input);

  const duplicate = await Event.findOne({
    eventCode: data.eventCode,
    _id: { $ne: id },
  });
  if (duplicate) {
    throw new AppError('Event code already exists.', 409);
  }

  try {
    const updated = await Event.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      throw new AppError('Event not found.', 404);
    }

    return toEventDto(updated);
  } catch (error) {
    if (isMongoDuplicateKeyError(error)) {
      throw new AppError('Event code already exists.', 409);
    }
    throw error;
  }
}

export async function deleteEvent(id: string): Promise<void> {
  assertValidObjectId(id);
  const deleted = await Event.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError('Event not found.', 404);
  }
}

export async function addEventSeats(id: string, rawSeats: unknown): Promise<EventDto> {
  assertValidObjectId(id);

  if (typeof rawSeats !== 'number' || !Number.isInteger(rawSeats) || rawSeats <= 0) {
    throw new AppError('Seats must be a positive whole number.', 400);
  }

  const updated = await Event.findByIdAndUpdate(
    id,
    { $inc: { availableSeats: rawSeats } },
    { new: true, runValidators: true },
  );

  if (!updated) {
    throw new AppError('Event not found.', 404);
  }

  return toEventDto(updated);
}
