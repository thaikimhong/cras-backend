import { Router } from 'express';
import {
  createDepartment,
  getDepartment,
  listDepartments,
  updateDepartment,
} from '../controllers/department.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { CreateDepartmentDto, UpdateDepartmentDto } from '../validation/department.validation';

const router = Router();

router.use('/departments', authenticate, authorizeRoles('admin'));

router.get('/departments', asyncHandler(listDepartments));
router.get('/departments/:id', asyncHandler(getDepartment));
router.post('/departments', validateBody(CreateDepartmentDto), asyncHandler(createDepartment));
router.put('/departments/:id', validateBody(UpdateDepartmentDto), asyncHandler(updateDepartment));

export default router;
