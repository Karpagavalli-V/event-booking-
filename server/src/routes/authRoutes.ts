import { Router } from 'express';
import { env } from '../config/env';
import {
  currentUserHandler,
  loginHandler,
  registerHandler,
} from '../controllers/authController';
import { authenticate } from '../middleware/authMiddleware';
import { createRateLimiter } from '../middleware/rateLimit';

const authRouter = Router();

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 25,
  skip: () => env.nodeEnv === 'test',
});

authRouter.post('/register', authRateLimiter, registerHandler);
authRouter.post('/login', authRateLimiter, loginHandler);
authRouter.get('/me', authenticate, currentUserHandler);

export default authRouter;
