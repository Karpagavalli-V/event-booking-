import type { NextFunction, Request, Response } from 'express';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
  type EventInput,
  type EventSearchQuery,
} from '../services/eventService';

function getRequestBody<T extends object>(req: Request): T {
  return (typeof req.body === 'object' && req.body !== null ? req.body : {}) as T;
}

function getEventIdParam(req: Request): string {
  const id = req.params.id;
  return Array.isArray(id) ? (id[0] ?? '') : (id ?? '');
}

export async function createEventHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = getRequestBody<EventInput>(req);
    const event = await createEvent(body);

    res.status(201).json({
      success: true,
      message: 'Event created successfully',
      data: { event },
    });
  } catch (error) {
    next(error);
  }
}

export async function listUpcomingEventsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const events = await listUpcomingEvents();

    res.status(200).json({
      success: true,
      data: { events },
    });
  } catch (error) {
    next(error);
  }
}

export async function searchEventsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const events = await searchEvents(req.query as EventSearchQuery);

    res.status(200).json({
      success: true,
      data: { events },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateEventHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = getRequestBody<EventInput>(req);
    const event = await updateEvent(getEventIdParam(req), body);

    res.status(200).json({
      success: true,
      message: 'Event updated successfully',
      data: { event },
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteEventHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await deleteEvent(getEventIdParam(req));

    res.status(200).json({
      success: true,
      message: 'Event deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}

export async function addEventSeatsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = getRequestBody<{ seats?: unknown }>(req);
    const event = await addEventSeats(getEventIdParam(req), body.seats);

    res.status(200).json({
      success: true,
      message: 'Seats added successfully',
      data: { event },
    });
  } catch (error) {
    next(error);
  }
}
