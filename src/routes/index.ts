import { Router } from 'express';
import healthRoutes from './health.routes';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import branchRoutes from './branch.routes';
import departmentRoutes from './department.routes';
import roomRoutes from './room.routes';
import doctorRoutes from './doctor.routes';
import timeSlotRoutes from './time-slot.routes';
import bookingRoutes from './booking.routes';
import paymentRoutes from './payment.routes';
import reportRoutes from './report.routes';

const router = Router();

router.use(healthRoutes);
router.use(authRoutes);
router.use(userRoutes);
router.use(branchRoutes);
router.use(departmentRoutes);
router.use(roomRoutes);
router.use(doctorRoutes);
router.use(timeSlotRoutes);
router.use(bookingRoutes);
router.use(paymentRoutes);
router.use(reportRoutes);

export default router;
