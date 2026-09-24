import { Router } from 'express';
import {
  getAppointmentTrendReport,
  getDepartmentReport,
  getDoctorReport,
  getNoShowReport,
  getOccupancyReport,
  getStatusSummaryReport,
} from '../controllers/report.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { asyncHandler } from '../utils/async-handler';

const router = Router();

router.use('/reports', authenticate, authorizeRoles('admin'));

router.get('/reports/occupancy', asyncHandler(getOccupancyReport));
router.get('/reports/no-show', asyncHandler(getNoShowReport));
router.get('/reports/appointments/trend', asyncHandler(getAppointmentTrendReport));
router.get('/reports/appointments/status-summary', asyncHandler(getStatusSummaryReport));
router.get('/reports/doctors', asyncHandler(getDoctorReport));
router.get('/reports/departments', asyncHandler(getDepartmentReport));

export default router;
