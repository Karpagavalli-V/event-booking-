import { Router } from 'express';
import {
  cancelBookingHandler,
  getMyBookingsHandler,
} from '../controllers/bookingController';
import { authenticate } from '../middleware/authMiddleware';

const bookingRouter = Router();

bookingRouter.get('/me', authenticate, getMyBookingsHandler);
bookingRouter.post('/:id/cancel', authenticate, cancelBookingHandler);

export default bookingRouter;
