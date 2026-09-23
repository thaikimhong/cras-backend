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

// Reads: patient (own bookings only, enforced in the service) + staff.
// Doctors are deliberately excluded — the spec only names PATIENT and
// ADMIN/RECEPTIONIST for booking visibility.
router.get('/bookings', authorizeRoles('patient', 'admin', 'receptionist'), asyncHandler(listBookings));
router.get('/bookings/:id', authorizeRoles('patient', 'admin', 'receptionist'), asyncHandler(getBooking));

// Only a patient books for themselves — patientId always comes from the JWT.
router.post('/bookings', authorizeRoles('patient'), validateBody(CreateBookingDto), asyncHandler(createBooking));

// The 4 lifecycle actions below take no request body at all — there is
// nothing to validate, so no validateBody() call here (class-validator's
// validate() actually throws on a DTO class with zero decorated properties,
// so a "reject unknown fields" empty-body DTO isn't a usable option either;
// any body content sent to these routes is simply ignored).

// Cancellation: patient (own) or staff (any) — ownership enforced in the service.
router.put(
  '/bookings/:id/cancel',
  authorizeRoles('patient', 'admin', 'receptionist'),
  asyncHandler(cancelBooking),
);

// Staff-only lifecycle actions.
router.put('/bookings/:id/check-in', authorizeRoles('admin', 'receptionist'), asyncHandler(checkInBooking));
router.put('/bookings/:id/complete', authorizeRoles('admin', 'receptionist'), asyncHandler(completeBooking));
router.put('/bookings/:id/no-show', authorizeRoles('admin', 'receptionist'), asyncHandler(markNoShow));

export default router;
