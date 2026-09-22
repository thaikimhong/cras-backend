import { Router } from 'express';
import {
  createUser,
  getUser,
  listUsers,
  updateUser,
  updateUserStatus,
} from '../controllers/user.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { CreateUserDto, UpdateUserDto, UpdateUserStatusDto } from '../validation/user.validation';

const router = Router();

router.use('/users', authenticate, authorizeRoles('admin'));

router.get('/users', asyncHandler(listUsers));
router.get('/users/:id', asyncHandler(getUser));
router.post('/users', validateBody(CreateUserDto), asyncHandler(createUser));
router.put('/users/:id', validateBody(UpdateUserDto), asyncHandler(updateUser));
router.put('/users/:id/status', validateBody(UpdateUserStatusDto), asyncHandler(updateUserStatus));

export default router;
