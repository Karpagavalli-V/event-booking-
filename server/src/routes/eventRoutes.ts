import { Router } from 'express';
import { bookEventHandler } from '../controllers/bookingController';
import {
  addEventSeatsHandler,
  createEventHandler,
  deleteEventHandler,
  listUpcomingEventsHandler,
  searchEventsHandler,
  updateEventHandler,
} from '../controllers/eventController';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware';

const eventRouter = Router();

eventRouter.get('/', listUpcomingEventsHandler);
eventRouter.get('/search', searchEventsHandler);
eventRouter.post('/', authenticate, authorizeRoles('admin'), createEventHandler);
eventRouter.put('/:id', authenticate, authorizeRoles('admin'), updateEventHandler);
eventRouter.delete('/:id', authenticate, authorizeRoles('admin'), deleteEventHandler);
eventRouter.post('/:id/add-seats', authenticate, authorizeRoles('admin'), addEventSeatsHandler);
eventRouter.post('/:id/book', authenticate, bookEventHandler);

export default eventRouter;
