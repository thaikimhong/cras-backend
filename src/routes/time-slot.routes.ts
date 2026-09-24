import { Router } from 'express';
import {
  createTimeSlot,
  deleteTimeSlot,
  getTimeSlot,
  listTimeSlots,
  updateTimeSlot,
} from '../controllers/time-slot.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { CreateTimeSlotDto, UpdateTimeSlotDto } from '../validation/time-slot.validation';

const router = Router();

router.use('/time-slots', authenticate);

router.get('/time-slots', asyncHandler(listTimeSlots));
router.get('/time-slots/:id', asyncHandler(getTimeSlot));

router.post(
  '/time-slots',
  authorizeRoles('admin', 'receptionist'),
  validateBody(CreateTimeSlotDto),
  asyncHandler(createTimeSlot),
);
router.put(
  '/time-slots/:id',
  authorizeRoles('admin', 'receptionist'),
  validateBody(UpdateTimeSlotDto),
  asyncHandler(updateTimeSlot),
);
router.delete('/time-slots/:id', authorizeRoles('admin', 'receptionist'), asyncHandler(deleteTimeSlot));

export default router;
