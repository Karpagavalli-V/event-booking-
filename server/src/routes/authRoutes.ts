import { Router } from 'express';
import {
  currentUserHandler,
  loginHandler,
  registerHandler,
} from '../controllers/authController';
import { authenticate } from '../middleware/authMiddleware';

const authRouter = Router();

authRouter.post('/register', registerHandler);
authRouter.post('/login', loginHandler);
authRouter.get('/me', authenticate, currentUserHandler);

export default authRouter;
