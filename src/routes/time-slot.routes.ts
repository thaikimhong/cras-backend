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

// Unlike Users/Branches/Departments/Rooms/Doctors (admin-only for every verb,
// including GET), time-slot reads are opened to any authenticated role.
// Receptionists and doctors need to see the schedule to do their jobs, and
// patients will need to browse available slots once Phase 7 adds booking —
// slot data itself carries no sensitive PII, so there's no reason to gate
// it behind admin. Mutations remain staff-only per the explicit Phase 6 spec.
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
