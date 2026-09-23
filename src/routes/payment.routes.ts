import { Router } from 'express';
import {
  createPayment,
  getPayment,
  getPaymentByBooking,
  updatePayment,
  updatePaymentStatus,
} from '../controllers/payment.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { CreatePaymentDto, UpdatePaymentDto, UpdatePaymentStatusDto } from '../validation/payment.validation';

const router = Router();

// Payments are recorded by staff, not self-reported by patients — a patient
// sees their own payment info nested inside their own booking detail
// instead (GET /bookings/:id), rather than through a separate endpoint here.
router.use('/payments', authenticate, authorizeRoles('admin', 'receptionist'));

router.post('/payments', validateBody(CreatePaymentDto), asyncHandler(createPayment));
router.get('/payments/:id', asyncHandler(getPayment));
router.get('/payments/booking/:bookingId', asyncHandler(getPaymentByBooking));
router.put('/payments/:id', validateBody(UpdatePaymentDto), asyncHandler(updatePayment));
router.put('/payments/:id/status', validateBody(UpdatePaymentStatusDto), asyncHandler(updatePaymentStatus));

export default router;
