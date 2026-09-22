import { Router } from 'express';
import { createBranch, getBranch, listBranches, updateBranch } from '../controllers/branch.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { CreateBranchDto, UpdateBranchDto } from '../validation/branch.validation';

const router = Router();

router.use('/branches', authenticate, authorizeRoles('admin'));

router.get('/branches', asyncHandler(listBranches));
router.get('/branches/:id', asyncHandler(getBranch));
router.post('/branches', validateBody(CreateBranchDto), asyncHandler(createBranch));
router.put('/branches/:id', validateBody(UpdateBranchDto), asyncHandler(updateBranch));

export default router;
