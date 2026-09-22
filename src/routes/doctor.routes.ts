import { Router } from 'express';
import {
  createDoctor,
  getDoctor,
  listDoctors,
  updateDoctor,
  updateDoctorStatus,
} from '../controllers/doctor.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { CreateDoctorDto, UpdateDoctorDto, UpdateDoctorStatusDto } from '../validation/doctor.validation';

const router = Router();

router.use('/doctors', authenticate, authorizeRoles('admin'));

router.get('/doctors', asyncHandler(listDoctors));
router.get('/doctors/:id', asyncHandler(getDoctor));
router.post('/doctors', validateBody(CreateDoctorDto), asyncHandler(createDoctor));
router.put('/doctors/:id', validateBody(UpdateDoctorDto), asyncHandler(updateDoctor));
router.put('/doctors/:id/status', validateBody(UpdateDoctorStatusDto), asyncHandler(updateDoctorStatus));

export default router;
