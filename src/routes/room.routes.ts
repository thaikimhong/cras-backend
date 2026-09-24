import { Router } from 'express';
import { createRoom, getRoom, listRooms, updateRoom } from '../controllers/room.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { CreateRoomDto, UpdateRoomDto } from '../validation/room.validation';

const router = Router();

router.use('/rooms', authenticate);

router.get('/rooms', authorizeRoles('admin', 'receptionist'), asyncHandler(listRooms));
router.get('/rooms/:id', authorizeRoles('admin', 'receptionist'), asyncHandler(getRoom));
router.post('/rooms', authorizeRoles('admin'), validateBody(CreateRoomDto), asyncHandler(createRoom));
router.put('/rooms/:id', authorizeRoles('admin'), validateBody(UpdateRoomDto), asyncHandler(updateRoom));

export default router;
