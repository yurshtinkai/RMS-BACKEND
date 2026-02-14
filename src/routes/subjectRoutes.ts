import express from 'express';
import {
    getAllSubjects,
    getSubjectById,
    createSubject,
    updateSubject,
    deleteSubject,
    getSubjectsByCourse
} from '../controllers/subjectController';
import { dashboardAuthMiddleware } from '../middleware/sessionAuthMiddleware';

const router = express.Router();

// Get all subjects
// Get all subjects
router.get('/', getAllSubjects);

// Get subjects by course
router.get('/course/:course', getAllSubjects); // Public now

// Get specific subject
router.get('/:id', getSubjectById);

// Create new subject (Admin/Registrar)
router.post('/', dashboardAuthMiddleware, createSubject);

// Update subject (Admin/Registrar)
router.put('/:id', dashboardAuthMiddleware, updateSubject);

// Delete subject (Admin/Registrar)
router.delete('/:id', dashboardAuthMiddleware, deleteSubject);

export default router; 