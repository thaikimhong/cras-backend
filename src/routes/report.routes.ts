import { Router } from 'express';
import {
  getAppointmentTrendReport,
  getDoctorReport,
  getNoShowReport,
  getOccupancyReport,
} from '../controllers/report.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { asyncHandler } from '../utils/async-handler';

const router = Router();

// MIS/reporting is management functionality — admin only, distinct from
// receptionist's day-to-day operational access (bookings, check-in, etc.).
router.use('/reports', authenticate, authorizeRoles('admin'));

router.get('/reports/occupancy', asyncHandler(getOccupancyReport));
router.get('/reports/no-show', asyncHandler(getNoShowReport));
router.get('/reports/appointments/trend', asyncHandler(getAppointmentTrendReport));
router.get('/reports/doctors', asyncHandler(getDoctorReport));

export default router;
