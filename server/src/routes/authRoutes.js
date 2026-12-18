import { Router } from 'express';
import { requireAuth } from '../lib/authMiddleware.js';
import {
  getCurrentSession,
  listDemoAccounts,
  loginUser,
  registerUmkmUser,
} from '../services/authService.js';

const router = Router();

router.post('/login', async (req, res, next) => {
  try {
    const session = await loginUser(req.body || {});
    res.json(session);
  } catch (err) {
    next(err);
  }
});

router.post('/register', async (req, res, next) => {
  try {
    const session = await registerUmkmUser(req.body || {});
    res.status(201).json(session);
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const session = await getCurrentSession(req.user.id);
    res.json(session);
  } catch (err) {
    next(err);
  }
});

router.get('/demo-accounts', async (_req, res, next) => {
  try {
    const accounts = await listDemoAccounts();
    res.json({ accounts });
  } catch (err) {
    next(err);
  }
});

export default router;
