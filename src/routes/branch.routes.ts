import { Router } from 'express';
import { createBranch, getBranch, listBranches, updateBranch } from '../controllers/branch.controller';
import { optionalAuthenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { CreateBranchDto, UpdateBranchDto } from '../validation/branch.validation';

const router = Router();

// Browsing branches is public (the patient portal needs it to build a
// branch picker before booking); creating/editing a branch stays admin-only.
router.use('/branches', optionalAuthenticate);

router.get('/branches', asyncHandler(listBranches));
router.get('/branches/:id', asyncHandler(getBranch));
router.post('/branches', authorizeRoles('admin'), validateBody(CreateBranchDto), asyncHandler(createBranch));
router.put('/branches/:id', authorizeRoles('admin'), validateBody(UpdateBranchDto), asyncHandler(updateBranch));

export default router;
