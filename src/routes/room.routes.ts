import { Router } from 'express';
import { createRoom, getRoom, listRooms, updateRoom } from '../controllers/room.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/role.middleware';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/async-handler';
import { CreateRoomDto, UpdateRoomDto } from '../validation/room.validation';

const router = Router();

router.use('/rooms', authenticate, authorizeRoles('admin'));

router.get('/rooms', asyncHandler(listRooms));
router.get('/rooms/:id', asyncHandler(getRoom));
router.post('/rooms', validateBody(CreateRoomDto), asyncHandler(createRoom));
router.put('/rooms/:id', validateBody(UpdateRoomDto), asyncHandler(updateRoom));

export default router;
