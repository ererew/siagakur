import { Router } from 'express';
import { requireRole } from '../lib/authMiddleware.js';
import { AppError } from '../lib/errorHandler.js';
import {
  getSystemObservability,
  listUsersForAdmin,
  updateUserRoleByAdmin,
} from '../services/adminService.js';

const router = Router();

router.use(requireRole('SUPER_ADMIN'));

router.get('/users', async (_req, res, next) => {
  try {
    const users = await listUsersForAdmin();
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/role', async (req, res, next) => {
  try {
    const targetUserId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
      throw new AppError('ID pengguna tidak valid.', 400);
    }
    const updatedUser = await updateUserRoleByAdmin(
      targetUserId,
      req.body?.role,
      req.user
    );
    res.json({ user: updatedUser });
  } catch (err) {
    next(err);
  }
});

router.get('/system', async (_req, res, next) => {
  try {
    const data = await getSystemObservability();
    res.json(data);
  } catch (err) {
    next(err);
  }
});

export default router;
