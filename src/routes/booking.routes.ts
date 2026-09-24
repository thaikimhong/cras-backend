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
import { optionalAuthenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { CreateBookingDto } from '../validation/booking.validation';

const router = Router();

// Creating a booking is reachable without an account (the patient portal
// books guests directly); every other booking action still requires a
// signed-in caller, enforced per-route below via authorizeRoles.
router.use('/bookings', optionalAuthenticate);

router.get('/bookings', authorizeRoles('patient', 'doctor', 'admin', 'receptionist'), asyncHandler(listBookings));
router.get('/bookings/:id', authorizeRoles('patient', 'doctor', 'admin', 'receptionist'), asyncHandler(getBooking));

// No authorizeRoles here: an anonymous guest must be able to create a
// booking too. The role check for signed-in callers happens inside the
// controller, since authorizeRoles would reject a request with no req.user.
router.post('/bookings', validateBody(CreateBookingDto), asyncHandler(createBooking));

router.put(
  '/bookings/:id/cancel',
  authorizeRoles('patient', 'admin', 'receptionist'),
  asyncHandler(cancelBooking),
);

router.put('/bookings/:id/check-in', authorizeRoles('admin', 'receptionist'), asyncHandler(checkInBooking));
router.put('/bookings/:id/complete', authorizeRoles('admin', 'receptionist'), asyncHandler(completeBooking));
router.put('/bookings/:id/no-show', authorizeRoles('admin', 'receptionist'), asyncHandler(markNoShow));

export default router;
