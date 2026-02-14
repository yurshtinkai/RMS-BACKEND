import express from 'express';
import {
    getAllSemesters,
    getSemesterById,
    createSemester,
    updateSemester,
    deleteSemester
} from '../controllers/semesterController';
import { dashboardAuthMiddleware } from '../middleware/sessionAuthMiddleware';

const router = express.Router();

// Get all active semesters
router.get('/', getAllSemesters);

// Get semester by ID
router.get('/:id', getSemesterById);

// Create semester
router.post('/', dashboardAuthMiddleware, createSemester);

// Update semester
router.put('/:id', dashboardAuthMiddleware, updateSemester);

// Delete semester
router.delete('/:id', dashboardAuthMiddleware, deleteSemester);

export default router;
