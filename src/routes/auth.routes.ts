import { Router } from 'express';
import { login, me } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { LoginDto } from '../validation/auth.validation';

const router = Router();

router.post('/auth/login', validateBody(LoginDto), asyncHandler(login));
router.get('/auth/me', authenticate, asyncHandler(me));

export default router;
