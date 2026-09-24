import { Router } from 'express';
import {
  createDoctor,
  getDoctor,
  listDoctors,
  updateDoctor,
  updateDoctorStatus,
} from '../controllers/doctor.controller';
import { optionalAuthenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { CreateDoctorDto, UpdateDoctorDto, UpdateDoctorStatusDto } from '../validation/doctor.validation';

const router = Router();

// Browsing doctors is public (the patient portal needs it to build a
// doctor picker before booking); creating/editing a doctor still requires
// staff via authorizeRoles below.
router.use('/doctors', optionalAuthenticate);

router.get('/doctors', asyncHandler(listDoctors));
router.get('/doctors/:id', asyncHandler(getDoctor));
router.post('/doctors', authorizeRoles('admin'), validateBody(CreateDoctorDto), asyncHandler(createDoctor));
router.put('/doctors/:id', authorizeRoles('admin'), validateBody(UpdateDoctorDto), asyncHandler(updateDoctor));
router.put(
  '/doctors/:id/status',
  authorizeRoles('admin'),
  validateBody(UpdateDoctorStatusDto),
  asyncHandler(updateDoctorStatus),
);

export default router;
