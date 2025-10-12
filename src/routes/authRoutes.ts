import { Router } from 'express';
import { login, changePassword } from '../controllers/authController';
import { studentSessionAuthMiddleware } from '../middleware/sessionAuthMiddleware';

const router = Router();

router.post('/login', login);
router.post('/change-password', studentSessionAuthMiddleware, changePassword);

export default router;