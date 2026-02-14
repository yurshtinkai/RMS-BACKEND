import express from 'express';
import { createStudentRegistration } from '../controllers/registrationController';
import { authMiddleware, registrarMiddleware } from '../middleware/authMiddleware';

const router = express.Router();

// Route for registrar to create a new student account
router.post('/create', authMiddleware, registrarMiddleware, createStudentRegistration);

export default router;