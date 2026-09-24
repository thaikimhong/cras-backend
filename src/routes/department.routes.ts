import { Router } from 'express';
import {
  createDepartment,
  getDepartment,
  listDepartments,
  updateDepartment,
} from '../controllers/department.controller';
import { optionalAuthenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { CreateDepartmentDto, UpdateDepartmentDto } from '../validation/department.validation';

const router = Router();

// Browsing departments is public (the patient portal needs it to build a
// department picker before booking); creating/editing a department stays admin-only.
router.use('/departments', optionalAuthenticate);

router.get('/departments', asyncHandler(listDepartments));
router.get('/departments/:id', asyncHandler(getDepartment));
router.post('/departments', authorizeRoles('admin'), validateBody(CreateDepartmentDto), asyncHandler(createDepartment));
router.put('/departments/:id', authorizeRoles('admin'), validateBody(UpdateDepartmentDto), asyncHandler(updateDepartment));

export default router;
