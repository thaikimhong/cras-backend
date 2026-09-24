import { Router } from 'express';
import {
  cancelBooking,
  checkInBooking,
  completeBooking,
  createBooking,
  getBooking,
  listBookings,
  markNoShow,
} from '../controllers/booking.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { CreateBookingDto } from '../validation/booking.validation';

const router = Router();

router.use('/bookings', authenticate);

router.get('/bookings', authorizeRoles('patient', 'doctor', 'admin', 'receptionist'), asyncHandler(listBookings));
router.get('/bookings/:id', authorizeRoles('patient', 'doctor', 'admin', 'receptionist'), asyncHandler(getBooking));

router.post(
  '/bookings',
  authorizeRoles('patient', 'admin', 'receptionist'),
  validateBody(CreateBookingDto),
  asyncHandler(createBooking),
);

router.put(
  '/bookings/:id/cancel',
  authorizeRoles('patient', 'admin', 'receptionist'),
  asyncHandler(cancelBooking),
);

router.put('/bookings/:id/check-in', authorizeRoles('admin', 'receptionist'), asyncHandler(checkInBooking));
router.put('/bookings/:id/complete', authorizeRoles('admin', 'receptionist'), asyncHandler(completeBooking));
router.put('/bookings/:id/no-show', authorizeRoles('admin', 'receptionist'), asyncHandler(markNoShow));

export default router;
